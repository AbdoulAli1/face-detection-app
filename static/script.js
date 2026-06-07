function sendImage() {
    let file = document.getElementById("imageInput").files[0];
    let model = document.getElementById("modelSelect").value;

    if (!file) {
        alert("Choisir une image !");
        return;
    }

    let img = new Image();
    img.src = URL.createObjectURL(file);

    img.onload = function () {
        let canvas = document.getElementById("canvas");
        let ctx = canvas.getContext("2d");

        // 🔥 taille fixe
        let displayWidth = 400;
        let scale = displayWidth / img.width;
        let displayHeight = img.height * scale;

        canvas.width = displayWidth;
        canvas.height = displayHeight;

        // dessiner image redimensionnée
        ctx.drawImage(img, 0, 0, displayWidth, displayHeight);

        let formData = new FormData();
        formData.append("image", file);
        formData.append("model", model); // 🔥 AJOUT IMPORTANT

        fetch("/predict", {
            method: "POST",
            body: formData
        })
        .then(res => res.json())
        .then(data => {

            // 🔥 CAS 1 : YOLO (avec boxes)
            if (model === "yolo") {
                data.forEach(det => {
                    let [x1, y1, x2, y2] = det.box;

                    // adapter les coordonnées
                    x1 *= scale;
                    y1 *= scale;
                    x2 *= scale;
                    y2 *= scale;

                    ctx.strokeStyle = "red";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

                    ctx.fillStyle = "red";
                    ctx.font = "16px Arial";
                    ctx.fillText(det.name + " (" + det.confidence + ")", x1, y1 - 5);
                });
            }

            // 🔥 CAS 2 : CNN (pas de box)
            else if (model === "cnn") {
                let result = data[0];

                ctx.fillStyle = "black";
                ctx.fillRect(0, 0, 260, 40);
                ctx.fillStyle = "white";
                ctx.font = "18px Arial";
                ctx.fillText(
                    result.name + " (" + result.confidence + ")",
                    10,
                    30
                );
            }
        })
        .catch(err => {
            console.error("Erreur :", err);
            alert("Erreur lors de la prédiction !");
        });
    }
}

function startCamera() {
    let video = document.getElementById("video");

    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            video.srcObject = stream;
        })
        .catch(err => {
            console.error("Erreur d'accès à la caméra :", err);
        });
}

function captureImage() {
    let video = document.getElementById("video");
    let canvas = document.getElementById("canvas");
    let ctx = canvas.getContext("2d");
    let model = document.getElementById("modelSelect").value;

    // taille fixe
    canvas.width = 400;
    canvas.height = 300;

    // capturer image depuis webcam
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // convertir en blob
    canvas.toBlob(blob => {

        let formData = new FormData();
        formData.append("image", blob);
        formData.append("model", model);

        fetch("/predict", {
            method: "POST",
            body: formData
        })
        .then(res => res.json())
        .then(data => {

            // YOLO
            if (model === "yolo") {
                data.forEach(det => {
                    let [x1, y1, x2, y2] = det.box;

                    ctx.strokeStyle = "red";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

                    ctx.fillStyle = "red";
                    ctx.fillText(det.name, x1, y1 - 5);
                });
            }

            // CNN
            else {
                let result = data[0];

                ctx.fillStyle = "black";
                ctx.fillRect(0, 0, 260, 40);

                ctx.fillStyle = "white";
                ctx.font = "18px Arial";
                ctx.fillText(
                    result.name + " (" + result.confidence + ")",
                    10,
                    25
                );
            }
        });

    }, "image/jpeg");
}