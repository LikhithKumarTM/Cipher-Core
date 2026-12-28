
import json
import logging
import platform
import subprocess
from datetime import datetime, timezone

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required

# =========================================================
# USB BLUEPRINT
# =========================================================

usb = Blueprint("usb", __name__)
logger = logging.getLogger("ciphercore.usb")


# =========================================================
# TIMESTAMP
# =========================================================

def timestamp():
    return datetime.now(timezone.utc).isoformat()


# =========================================================
# WINDOWS USB SCANNER
# =========================================================

def scan_windows_usb():

    if platform.system() != "Windows":
        raise RuntimeError("USB scanning requires Windows 10/11.")

    script = r"""
$ErrorActionPreference = 'Stop'

$items = @(
    Get-PnpDevice -PresentOnly | Where-Object {
        $_.InstanceId -match '^(USB|USBSTOR)\\' -or
        $_.Class -eq 'WPD' -or
        $_.FriendlyName -match 'MTP|Portable Device|Android|iPhone|Phone'
    } | ForEach-Object {
        [PSCustomObject]@{
            Name = [string]$_.FriendlyName
            Class = [string]$_.Class
            Status = [string]$_.Status
            InstanceId = [string]$_.InstanceId
        }
    }
)

ConvertTo-Json -InputObject @($items) -Compress
"""

    result = subprocess.run(
        [
            "powershell.exe",
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            script,
        ],
        capture_output=True,
        text=True,
        timeout=25,
        check=False,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )

    if result.returncode != 0:
        logger.error(
            "USB scan failed: %s",
            result.stderr[:1000]
        )
        raise RuntimeError("Windows device enumeration failed.")

    output = result.stdout.strip()

    if not output:
        return []

    try:
        raw_devices = json.loads(output)
    except json.JSONDecodeError as exc:
        logger.error("Invalid PowerShell JSON: %s", output[:1000])
        raise RuntimeError("Invalid Windows device scan response.") from exc

    if isinstance(raw_devices, dict):
        raw_devices = [raw_devices]

    found = []
    seen = set()
    checked_at = timestamp()

    for item in raw_devices:

        if not isinstance(item, dict):
            continue

        instance_id = (item.get("InstanceId") or "").strip()

        if not instance_id:
            continue

        if instance_id.casefold() in seen:
            continue

        seen.add(instance_id.casefold())

        name = (item.get("Name") or "USB Device").strip()
        device_class = (item.get("Class") or "Unknown").strip()
        pnp_status = (item.get("Status") or "Unknown").strip()

        combined = f"{name} {device_class} {instance_id}".lower()

        # =================================================
        # DEVICE TYPE
        # =================================================

        if (
            "mtp" in combined
            or "portable device" in combined
            or "android" in combined
            or "iphone" in combined
            or "phone" in combined
            or device_class.lower() == "wpd"
        ):
            device_type = "Mobile / Portable Device"

        elif instance_id.upper().startswith("USBSTOR\\"):
            device_type = "USB Storage"

        elif "hub" in name.lower():
            device_type = "USB Hub"

        elif "keyboard" in combined:
            device_type = "USB Keyboard"

        elif "mouse" in combined:
            device_type = "USB Mouse"

        elif "camera" in combined or "webcam" in combined:
            device_type = "USB Camera"

        elif "printer" in combined:
            device_type = "USB Printer"

        elif "audio" in combined or "microphone" in combined:
            device_type = "USB Audio Device"

        elif "bluetooth" in combined:
            device_type = "USB Bluetooth Adapter"

        elif "network" in combined or "wireless" in combined:
            device_type = "USB Network Adapter"

        else:
            device_type = "USB Device"

        # =================================================
        # DEVICE RECORD
        # =================================================

        found.append({
            "id": instance_id,
            "device_id": instance_id,
            "instance_id": instance_id,

            "device": name,
            "device_name": name,

            "device_type": device_type,

            "manufacturer": "Check Windows Device Manager",
            "storage": "Not applicable",

            "computer": platform.node() or "This computer",

            "status": (
                "Connected"
                if pnp_status.casefold() == "ok"
                else pnp_status
            ),

            "pnp_status": pnp_status,
            "class": device_class,

            "ip_address": None,
            "location": None,

            "last_detected": checked_at,
            "detected_at": checked_at,
        })

    return found


# =========================================================
# USB DEVICES API
# GET /api/usb/
# =========================================================

@usb.route("/", methods=["GET"])
@jwt_required()
def get_usb_devices():

    try:

        devices = scan_windows_usb()

        return jsonify({
            "success": True,
            "count": len(devices),
            "devices": devices,
            "checked_at": timestamp(),

            "message": (
                "USB scan completed."
                if devices
                else (
                    "No matching devices found. Check the cable, "
                    "phone USB mode, and Windows Device Manager."
                )
            ),
        }), 200

    except subprocess.TimeoutExpired:

        logger.exception("USB scan timed out")

        return jsonify({
            "success": False,
            "message": "USB scan timed out. Please try again.",
        }), 504

    except Exception as exc:

        logger.exception("USB detection failed")

        return jsonify({
            "success": False,
            "message": "USB detection failed. Check the Flask terminal.",
            "error": str(exc),
        }), 500


# =========================================================
# USB HISTORY API
# GET /api/usb/history
# =========================================================

@usb.route("/history", methods=["GET"])
@jwt_required()
def usb_history():

    try:

        devices = scan_windows_usb()

        return jsonify({
            "success": True,
            "count": len(devices),
            "devices": devices,
            "history": devices,
            "checked_at": timestamp(),
        }), 200

    except subprocess.TimeoutExpired:

        logger.exception("USB history scan timed out")

        return jsonify({
            "success": False,
            "message": "USB scan timed out.",
        }), 504

    except Exception as exc:

        logger.exception("USB history scan failed")

        return jsonify({
            "success": False,
            "message": "Could not scan USB devices.",
            "error": str(exc),
        }), 500
