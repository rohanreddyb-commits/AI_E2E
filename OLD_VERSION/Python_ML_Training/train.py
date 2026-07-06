import os
import sys
import shutil
import argparse
import torch
from ultralytics import YOLO

def check_device():
    """
    Checks if CUDA is available and verifies if PyTorch can allocate and run code on the GPU.
    Falls back to CPU if there is an architecture mismatch (e.g. sm_120 Blackwell warning).
    """
    print("=" * 60)
    print("DEVICE CHECK")
    print("=" * 60)
    print(f"PyTorch version: {torch.__version__}")
    print(f"CUDA available: {torch.cuda.is_available()}")
    
    if not torch.cuda.is_available():
        print("CUDA is not available. Using CPU for training.")
        return "cpu"
        
    device_name = torch.cuda.get_device_name(0)
    print(f"CUDA device detected: {device_name}")
    
    try:
        # Test tensor allocation and calculation to verify architecture compatibility
        print("Testing GPU compatibility with a dummy tensor operation...")
        x = torch.randn(2, 2).cuda()
        y = x * 2
        print(f"Dummy output: {y}")
        print("GPU verification passed! Training will run on GPU.")
        return 0  # device index 0 for YOLO
    except Exception as e:
        print("\n" + "!" * 60)
        print("GPU VERIFICATION FAILED!")
        print(f"Error: {e}")
        print("This is likely due to an architectural mismatch (e.g., Blackwell sm_120 compatibility).")
        print("Falling back to CPU for training.")
        print("!" * 60 + "\n")
        return "cpu"

def main():
    parser = argparse.ArgumentParser(description="Train YOLOv8 on Web UI Elements Dataset")
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    parser.add_argument("--imgsz", type=int, default=640, help="Image size")
    args = parser.parse_args()

    # Determine device
    device = check_device()
    
    # Path configuration
    base_dir = os.path.dirname(os.path.abspath(__file__))
    yaml_path = os.path.join(base_dir, "archive-UI", "dataset.yaml")
    
    if not os.path.exists(yaml_path):
        print(f"Error: dataset.yaml not found at {yaml_path}")
        sys.exit(1)
        
    print("\n" + "=" * 60)
    print("STARTING TRAINING")
    print("=" * 60)
    print(f"Dataset YAML: {yaml_path}")
    print(f"Epochs: {args.epochs}")
    print(f"Batch size: {args.batch}")
    print(f"Image size: {args.imgsz}")
    print(f"Training Device: {device}")
    print("=" * 60 + "\n")
    
    # Initialize YOLOv8 Nano model
    print("Initializing YOLOv8n model...")
    model = YOLO("yolov8n.pt")
    
    # Run training
    results = model.train(
        data=yaml_path,
        epochs=args.epochs,
        batch=args.batch,
        imgsz=args.imgsz,
        device=device,
        project=os.path.join(base_dir, "runs"),
        name="ui_elements_detection"
    )
    
    print("\n" + "=" * 60)
    print("TRAINING COMPLETED")
    print("=" * 60)
    
    # Locate best.pt
    best_weights_path = os.path.join(base_dir, "runs", "ui_elements_detection", "weights", "best.pt")
    if os.path.exists(best_weights_path):
        print(f"Found best weights at: {best_weights_path}")
        
        # Copy to backend models directory
        backend_models_dir = os.path.join(os.path.dirname(base_dir), "backend", "models")
        os.makedirs(backend_models_dir, exist_ok=True)
        dest_path = os.path.join(backend_models_dir, "best.pt")
        
        print(f"Copying best weights to backend: {dest_path}")
        shutil.copy(best_weights_path, dest_path)
        print("Success! Model is now deployed to backend.")
    else:
        print("Warning: Could not locate best.pt weights after training.")

if __name__ == "__main__":
    main()
