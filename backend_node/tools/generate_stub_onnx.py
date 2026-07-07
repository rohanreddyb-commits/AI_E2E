import sys
import subprocess
import os

def install_packages():
    print("Installing required python packages for ONNX stub generation...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "numpy", "scikit-learn", "skl2onnx", "onnx"])

try:
    import numpy as np
    from sklearn.ensemble import RandomForestClassifier
    from skl2onnx import convert_sklearn
    from skl2onnx.common.data_types import FloatTensorType
    import onnx
except ImportError:
    install_packages()
    import numpy as np
    from sklearn.ensemble import RandomForestClassifier
    from skl2onnx import convert_sklearn
    from skl2onnx.common.data_types import FloatTensorType
    import onnx

# Create dummy training data with 10 features
X = np.random.rand(100, 10).astype(np.float32)
y = np.random.randint(0, 2, size=100)

# Train a small RF classifier
model = RandomForestClassifier(n_estimators=10, max_depth=4, random_state=42)
model.fit(X, y)

# Convert to ONNX format with zipmap disabled to output probabilities as a tensor
initial_type = [('input', FloatTensorType([None, 10]))]
options = {id(model): {'zipmap': False}}
onnx_model = convert_sklearn(model, initial_types=initial_type, options=options)

# Save to target directory
current_dir = os.path.dirname(os.path.abspath(__file__))
out_dir = os.path.abspath(os.path.join(current_dir, '../server/ml/model'))
os.makedirs(out_dir, exist_ok=True)
onnx_path = os.path.join(out_dir, 'risk_model.onnx')
onnx.save(onnx_model, onnx_path)
print(f"Placeholder ONNX model successfully generated at: {onnx_path}")
