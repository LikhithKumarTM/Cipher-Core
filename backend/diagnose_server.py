
from flask import Flask, jsonify

app = Flask(__name__)

@app.route("/")
def home():
    print("HOME ROUTE REACHED", flush=True)
    return jsonify(status="ok"), 200

@app.route("/api/health")
def health():
    print("HEALTH ROUTE REACHED", flush=True)
    return jsonify(
        status="ok",
        message="Test server responding"
    ), 200

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False,
        threaded=True,
    )
