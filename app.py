from flask import Flask, render_template, request, jsonify
import numpy as np
import cv2
from ultralytics import YOLO
from tensorflow.keras.models import load_model

app = Flask(__name__)

model = YOLO("model/best-2.pt")
cnn_model = load_model("model/cnn_face_model.h5")
#cnn_model.summary()

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    file = request.files['image']
    model_type = request.form.get("model")

    img = cv2.imdecode(np.frombuffer(file.read(), np.uint8), cv2.IMREAD_COLOR)

    if model_type == "yolo":
        results = model(img)

        detections = []

        for r in results:
            for box in r.boxes:
                cls = int(box.cls[0])
                name = model.names[cls]
                conf = float(box.conf[0])
                x1, y1, x2, y2 = map(int, box.xyxy[0])

                detections.append({
                    "name": name,
                    "confidence": round(conf, 2),
                    "box": [x1, y1, x2, y2]
                })
        return jsonify(detections)
    
    elif model_type == "cnn":
        img_cnn = preprocess_cnn(img)
        prediction = cnn_model.predict(img_cnn)
        
        class_name = ["ali", "jesus", "josue"]
        
        predicted_class = class_name[np.argmax(prediction)]
        confidence = float(np.max(prediction))
        
        return jsonify([{
            "name": predicted_class,
            "confidence": round(confidence, 2),
            "box": None
        }])
    
def preprocess_cnn(img):
    img = cv2.resize(img, (128, 128,))
    img = img / 255.0
    img = np.reshape(img,(1, 128, 128, 3))
    return img

if __name__ == '__main__':
    app.run(debug=True)