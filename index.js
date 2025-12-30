import express from "express";
import mysql from "mysql";

const app = express();
app.use(express.json());

app.listen(5000, () => {
  console.log("Server is running on port 5000");
});

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "university",
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
  } else {
    console.log("Connected to MySQL database");
  }
});

function isValidJSON(text) {
  if (typeof text !== "string") return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}


app.post("/addstudent", (req, res) => {
  if (!req.body) {
    return res.status(400).json({ error: "Request body is missing." });
  }

  if (!isValidJSON(JSON.stringify(req.body))) {
    return res.status(400).json({ error: "Invalid JSON format." });
  }

  const { Fname, Lname, Phone, Address } = req.body;

  const errors = [];
  if (!Fname) errors.push("First name is required.");
  if (!Lname) errors.push("Last name is required.");
  if (!Phone) errors.push("Phone number is required.");

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const q =
    "INSERT INTO student (Fname, Lname, Phone, Address) VALUES (?, ?, ?, ?)";

  db.query(q, [Fname, Lname, Phone, Address || null], (err, data) => {
    if (err) {
      if (err.code === "ECONNREFUSED") {
        return res
          .status(500)
          .json({ error: "Database connection was refused." });
      }
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(400).json({ error: err.sqlMessage });
      }
      console.error(err);
      return res.status(500).json({ error: err.sqlMessage });
    }

    return res.status(200).json({
      message: "Student added successfully.",
      insertId: data.insertId,
    });
  });
});


app.get("/students", (req, res) => {
  const q = "SELECT * FROM student";

  db.query(q, (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch students" });
    }

    if (data.length === 0) {
      return res.status(204).json({ message: "No students found." });
    }

    return res.status(200).json(data);
  });
});


app.get("/students/:id", (req, res) => {
  const id = req.params.id;

  if (!id) {
    return res.status(400).json({ error: "Student ID is required." });
  }

  if (isNaN(Number(id))) {
    return res.status(400).json({ error: "Student ID must be a number." });
  }

  const q = "SELECT * FROM student WHERE Student_ID = ?";

  db.query(q, [id], (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch student" });
    }

    if (data.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(data[0]);
  });
});


app.put("/students/:id", (req, res) => {
  const id = req.params.id;
  const { Fname, Lname, Phone, Address } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Student ID is required." });
  }

  if (isNaN(Number(id))) {
    return res.status(400).json({ error: "Student ID must be a number." });
  }

  const errors = [];
  if (!Fname) errors.push("First name is required.");
  if (!Lname) errors.push("Last name is required.");
  if (!Phone) errors.push("Phone number is required.");

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const q =
    "UPDATE student SET Fname = ?, Lname = ?, Phone = ?, Address = ? WHERE id = ?";

  db.query(q, [Fname, Lname, Phone, Address || null, id], (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to update student" });
    }

    if (data.affectedRows === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json({ message: "Student updated successfully" });
  });
});
