from flask import Flask, render_template, request, jsonify
import os

app = Flask(__name__)

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'}

def is_valid_image_input(value):
    if not value:
        return False
    # http / https URL
    if value.startswith("http://") or value.startswith("https://"):
        return True
    # base64 data URL from file upload
    if value.startswith("data:image/"):
        return True
    # Local file path — check extension
    ext = os.path.splitext(value)[1].lower()
    if ext in ALLOWED_EXTENSIONS:
        return True
    return False

@app.route("/", methods=["GET"])
def index():
    return render_template("index.html")

@app.route("/generate", methods=["POST"])
def generate():
    name      = request.form.get("name", "").strip()
    bio       = request.form.get("bio", "").strip()
    image_url = request.form.get("image_url", "").strip()

    errors = {}

    if not name or len(name) < 2:
        errors["name"] = "Full name is required (min 2 chars)."
    if not bio or len(bio) < 10:
        errors["bio"] = "Bio is required (min 10 chars)."
    if not is_valid_image_input(image_url):
        errors["image_url"] = "Please provide a valid image URL or upload an image file."

    if errors:
        return jsonify({"success": False, "errors": errors})

    return jsonify({
        "success": True,
        "profile": {
            "name":      name,
            "bio":       bio,
            "image_url": image_url,
        }
    })

if __name__ == "__main__":
    app.run(debug=True)