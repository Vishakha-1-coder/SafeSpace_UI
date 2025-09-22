# ======================================================
# 1. Imports & Configuration
# ======================================================
import os
import shutil
import base64
import uuid
import json
import tempfile
from collections import deque
from dotenv import load_dotenv

import cv2
import numpy as np
import tensorflow as tf
import cloudinary
from cloudinary.uploader import upload

from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from tensorflow.keras.models import load_model, Model
from tensorflow.keras.layers import Input

# ======================================================
# 2. Environment & App Setup
# ======================================================
load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ======================================================
# 3. Model & Cloudinary Setup
# ======================================================
# --- Constants ---
CNN_PATH = "final_cnn_model.keras"
GRU_PATH = "final_gru_attn_model_stepdecay.keras"
IMG_SIZE = (224, 224)
SEQUENCE_LENGTH = 16
ANOMALY_THRESHOLD = 0.7

# --- CORRECTED & FINAL Model Loading ---
try:
    print("Loading base CNN model...")
    base_cnn_model = load_model(CNN_PATH, compile=False)
    
    # Create a new functional model from the sequential one
    inp = Input(shape=(*IMG_SIZE, 3), name="new_input_layer")
    x = base_cnn_model(inp)
    
    # Create the final, full model
    cnn_full = Model(inputs=inp, outputs=x, name="cnn_full_functional")
    print(f"[INFO] Full CNN model created successfully.")

    # 👇 IMPORTANT: Replace 'dense' with the actual name of your CNN's feature layer
    # You can find the name by running base_cnn_model.summary()
    feature_layer_name = 'dense' 
    feature_layer_output = base_cnn_model.get_layer(feature_layer_name).output 
    feature_extractor = Model(inputs=inp, outputs=feature_layer_output, name="cnn_feature_extractor")
    
    print(f"[INFO] Feature extractor created with output shape: {feature_extractor.output_shape}")
    if feature_extractor.output_shape[-1] != 128:
         print(f"❌ WARNING: Feature extractor output shape is {feature_extractor.output_shape[-1]}, but GRU expects 128. Check the layer name.")

    print("Loading GRU model...")
    gru_model = load_model(GRU_PATH, compile=False)
    print(f"[INFO] GRU model loaded successfully.")
    
    MODELS_LOADED = True
except Exception as e:
    print(f"❌ CRITICAL ERROR: Could not load models. {e}")
    MODELS_LOADED = False

# --- Cloudinary Config ---
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET")
)
print("✅ Cloudinary configuration loaded.")


# ======================================================
# 4. Helper Functions
# ======================================================
def preprocess_frame(frame, target_size=IMG_SIZE):
    h, w, _ = frame.shape
    scale = min(target_size[0] / h, target_size[1] / w)
    new_w, new_h = int(w * scale), int(h * scale)
    resized = cv2.resize(frame, (new_w, new_h), interpolation=cv2.INTER_AREA)
    result = np.full((target_size[0], target_size[1], 3), 0, dtype=np.uint8)
    top = (target_size[0] - new_h) // 2
    left = (target_size[1] - new_w) // 2
    result[top:top+new_h, left:left+new_w] = resized
    return np.expand_dims(result.astype("float32") / 255.0, axis=0)

def decode_base64_image(base64_string):
    if "," in base64_string:
        base64_string = base64_string.split(',')[1]
    try:
        img_bytes = base64.b64decode(base64_string)
        img_array = np.frombuffer(img_bytes, dtype=np.uint8)
        return cv2.imdecode(img_array, cv2.IMREAD_COLOR)
    except Exception:
        return None

def draw_text_with_shadow(img, text, org, font_scale, color, thickness=2):
    shadow_pos = (org[0] + 2, org[1] + 2)
    font = cv2.FONT_HERSHEY_SIMPLEX
    cv2.putText(img, text, shadow_pos, font, font_scale, (0, 0, 0), thickness * 2, cv2.LINE_AA)
    cv2.putText(img, text, org, font, font_scale, color, thickness, cv2.LINE_AA)


# ======================================================
# 5. API Endpoints
# ======================================================
@app.get("/")
def read_root():
    return {"status": "SafeSpace API is running.", "models_loaded": MODELS_LOADED}

@app.post("/detect-anomaly")
async def detect_anomaly(video: UploadFile = File(...)):
    if not MODELS_LOADED:
        return JSONResponse(status_code=500, content={"error": "Models are not loaded on the server."})
    
    video_path = os.path.join(tempfile.gettempdir(), f"batch_{uuid.uuid4().hex}.mp4")
    with open(video_path, "wb") as buffer:
        shutil.copyfileobj(video.file, buffer)

    cap = cv2.VideoCapture(video_path)
    anomaly_urls = []
    frame_buffer = deque(maxlen=SEQUENCE_LENGTH)
    print(f"🎥 Processing uploaded video (batch): {video.filename}")

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        inp = preprocess_frame(frame)
        features = feature_extractor.predict(inp, verbose=0)
        cnn_score = cnn_full.predict(inp, verbose=0)[0][0]
        frame_buffer.append(features[0])
        
        if len(frame_buffer) == SEQUENCE_LENGTH:
            features_seq = np.expand_dims(np.array(frame_buffer, dtype=np.float32), axis=0)
            gru_score = gru_model.predict(features_seq, verbose=0)[0][0]
            ensemble_score = (cnn_score + gru_score) / 2
            
            if ensemble_score > ANOMALY_THRESHOLD:
                print(f"  ⚠️ Anomaly detected (Ensemble: {ensemble_score:.2f})")
                _, img_buffer = cv2.imencode('.jpg', frame)
                result = upload(img_buffer.tobytes(), folder="anomaly_frames")
                anomaly_urls.append(result['secure_url'])

    cap.release()
    os.remove(video_path)
    print(f"✅ Finished batch processing. Found {len(anomaly_urls)} anomalies.")
    return {"anomalies_detected": len(anomaly_urls), "frame_urls": anomaly_urls}

@app.post("/upload-for-live-stream")
async def upload_for_live_stream(video: UploadFile = File(...)):
    video_id = f"live_{uuid.uuid4().hex}.mp4"
    video_path = os.path.join(tempfile.gettempdir(), video_id)
    with open(video_path, "wb") as buffer:
        shutil.copyfileobj(video.file, buffer)
    print(f"Video saved for live streaming with ID: {video_id}")
    return JSONResponse({"video_id": video_id})

@app.get("/stream-analyzed-video/{video_id}")
async def stream_analyzed_video(video_id: str):
    if not MODELS_LOADED:
        return JSONResponse(status_code=500, content={"error": "Models are not loaded on the server."})

    video_path = os.path.join(tempfile.gettempdir(), video_id)
    if not os.path.exists(video_path):
        return JSONResponse(status_code=404, content={"error": "Video not found."})

    def generate_frames():
        cap = cv2.VideoCapture(video_path)
        frame_buffer = deque(maxlen=SEQUENCE_LENGTH)
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret: break
            
            inp = preprocess_frame(frame)
            features = feature_extractor.predict(inp, verbose=0)
            cnn_score = cnn_full.predict(inp, verbose=0)[0][0]
            frame_buffer.append(features[0])
            
            ensemble_score = cnn_score
            if len(frame_buffer) == SEQUENCE_LENGTH:
                features_seq = np.expand_dims(np.array(frame_buffer, dtype=np.float32), axis=0)
                gru_score = gru_model.predict(features_seq, verbose=0)[0][0]
                ensemble_score = (cnn_score + gru_score) / 2
            
            status_text = "ANOMALY" if ensemble_score > ANOMALY_THRESHOLD else "NORMAL"
            color = (0, 0, 255) if status_text == "ANOMALY" else (0, 255, 0)
            
            draw_text_with_shadow(frame, f"STATUS: {status_text}", (20, 50), 1.0, color, thickness=2)
            draw_text_with_shadow(frame, f"SCORE: {ensemble_score:.2f}", (20, 100), 1.0, (255, 255, 255), thickness=2)
            
            (flag, encodedImage) = cv2.imencode(".jpg", frame)
            if not flag: continue
            yield(b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + bytearray(encodedImage) + b'\r\n')
        
        cap.release()
        os.remove(video_path)

    return StreamingResponse(generate_frames(), media_type="multipart/x-mixed-replace;boundary=frame")

@app.websocket("/ws/live-analysis")
async def websocket_live_analysis(websocket: WebSocket):
    await websocket.accept()
    print("🔌 WebSocket connection established for live analysis.")
    if not MODELS_LOADED:
        await websocket.close(code=1011, reason="Models not loaded on server.")
        return
        
    frame_buffer = deque(maxlen=SEQUENCE_LENGTH)
    try:
        while True:
            data = await websocket.receive_text()
            frame = decode_base64_image(data)
            if frame is None: continue
            
            inp = preprocess_frame(frame)
            features = feature_extractor.predict(inp, verbose=0)
            cnn_score = cnn_full.predict(inp, verbose=0)[0][0]
            frame_buffer.append(features[0])
            
            ensemble_score = cnn_score
            anomaly = False
            gru_score = 0.0
            if len(frame_buffer) == SEQUENCE_LENGTH:
                features_seq = np.expand_dims(np.array(frame_buffer, dtype=np.float32), axis=0)
                gru_score = gru_model.predict(features_seq, verbose=0)[0][0]
                ensemble_score = (cnn_score + gru_score) / 2
            
            anomaly = ensemble_score > ANOMALY_THRESHOLD

            await websocket.send_json({
                "anomaly": bool(anomaly),
                "cnn_score": float(cnn_score),
                "gru_score": float(gru_score),
                "ensemble": float(ensemble_score)
            })
                
    except WebSocketDisconnect:
        print("🔌 WebSocket connection closed.")
    except Exception as e:
        print(f"❌ An error occurred in WebSocket: {e}")