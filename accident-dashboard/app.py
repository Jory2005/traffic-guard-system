from flask import Flask, render_template, request, redirect, session, jsonify
import random

app = Flask(__name__)
app.secret_key = "1122334455"

# -------------------------------
# USER DATABASE
# -------------------------------
users = {
    "admin@traffic.com": {
        "password": "admin123",
        "role": "admin",
        "name": "Admin User"
    },
    "authority@traffic.com": {
        "password": "auth123",
        "role": "authority",
        "name": "Authority Officer"
    },
    "guest@traffic.com": {
        "password": "guest123",
        "role": "guest",
        "name": "Guest User"
    }
}

ALERTS_DB = [
    {
        "id": "ALT-2024-001",
        "title": "Accident (ALT-2024-001)",
        "location": "King Fahd Road North",
        "severity": "red",
        "severity_label": "High",
        "time": "05:12 AM",
        "description": "Multi-vehicle collision detected by ED-001.",
        "lat": 24.774265,
        "lon": 46.738586,
        "status": "Pending"
    },
    {
        "id": "ALT-2024-002",
        "title": "Congestion (ALT-2024-002)",
        "location": "Olaya District",
        "severity": "orange",
        "severity_label": "Medium",
        "time": "04:58 AM",
        "description": "Heavy traffic detected by ED-002.",
        "lat": 24.7136,
        "lon": 46.6753,
        "status": "Pending"
    },
    {
        "id": "ALT-2024-003",
        "title": "Stopped Vehicle (ALT-2024-003)",
        "location": "King Abdullah Road",
        "severity": "green",          
        "severity_label": "Low",
        "time": "04:40 AM",
        "description": "Vehicle stopped for more than 3 minutes.",
        "lat": 24.7743,
        "lon": 46.7000,
        "status": "Pending"
    }
]

# -------------------------------
# ROLE SELECTION PAGE
# -------------------------------
@app.route('/select-role')
def select_role():
    return render_template('select_role.html')


# -------------------------------
# LOGIN PAGE (EMAIL + PASSWORD)
# -------------------------------
@app.route('/login', methods=['GET', 'POST'])
def login():
    # GET -> show email/password page
    if request.method == 'GET':
        role = request.args.get('role')
        if not role:
            return redirect('/select-role')
        return render_template('login.html', role=role)

    # POST -> validate login
    email = request.form.get('email')
    password = request.form.get('password')
    role = request.form.get('role')

    if email in users and users[email]["password"] == password:
        
        session['role'] = users[email]["role"]
        session['email'] = email
        session['name'] = users[email]["name"]
        return redirect('/')
    else:
        return render_template('login.html', role=role, error="Invalid email or password")


# -------------------------------
# LOGOUT
# -------------------------------
@app.route('/logout')
def logout():
    session.clear()
    return redirect('/select-role')


# -------------------------------
# DASHBOARD
# -------------------------------
@app.route('/')
def dashboard():
    if 'role' not in session:
        return redirect('/select-role')

    return render_template('dashboard.html', role=session['role'], name=session['name'])


# -------------------------------
# TRAFFIC DATA API
# -------------------------------
@app.route('/traffic_data')
def traffic_data():
    labels = [f"{h:02d}:00" for h in range(9, 20)]
    vehicles = [random.randint(200, 800) for _ in labels]
    alerts = [random.randint(0, 8) for _ in labels]

    return jsonify({
        "labels": labels,
        "vehicles": vehicles,
        "alerts": alerts
    })


# -------------------------------
# DEVICE STATUS API
# -------------------------------
@app.route('/device_status')
def device_status():
    devices = [
        {"id": "ED-001", "location": "King Fahd Road North", "status": "Online", "lat": 24.774265, "lon": 46.738586},
        {"id": "ED-002", "location": "Olaya District", "status": "Online", "lat": 24.7136, "lon": 46.6753},
        {"id": "ED-003", "location": "King Abdullah Road", "status": "Offline", "lat": 24.7743, "lon": 46.7000},
        {"id": "ED-004", "location": "King Fahd Road", "status": "Online", "lat": 24.6800, "lon": 46.7200}
    ]
    return jsonify(devices)


# -------------------------------
# ALERTS API (GET)
# -------------------------------
@app.route('/alerts_data')
def alerts_data():
    
    if 'role' not in session:
        return jsonify({"error": "Unauthorized"}), 401

    return jsonify(ALERTS_DB)


# -------------------------------
@app.route('/alerts_update', methods=['POST'])
def alerts_update():
    if 'role' not in session:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json(force=True) or {}
    alert_id = data.get("id")
    new_status = data.get("status")

    allowed = {"Pending", "Verified", "FalseAlarm", "Resolved"}
    if not alert_id or new_status not in allowed:
        return jsonify({"error": "Invalid request"}), 400

    for alert in ALERTS_DB:
        if alert["id"] == alert_id:
            alert["status"] = new_status
            return jsonify(alert)

    return jsonify({"error": "Alert not found"}), 404


# -------------------------------
# RUN APP
# -------------------------------
if __name__ == '__main__':
    app.run(debug=True)