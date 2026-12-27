
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// MySQL Connection
const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "436521",
    database: "my_company_db"
});

// Scenario 1: Backend returns WRONG data
app.post("/api/employees/wrong", (req, res) => {

    const { ssn } = req.body;

    // Intentionally returning incorrect data
    const wrongEmployee = {
        ssn: ssn,
        fname: "Mohamed",
        lname: "Hassan",
        salary: 5000
    };

    res.json({
        status: "success",
        source: "Hardcoded Data",
        employee: wrongEmployee
    });
});


// Scenario 2: Backend retrieves REAL data from MySQL
app.post("/api/employees/correct", async (req, res) => {

    try {

        const { ssn } = req.body;

        const [rows] = await db.execute(
            "SELECT fname, lname, ssn, salary, dno FROM employee WHERE ssn = ?",
            [ssn]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Employee not found"
            });
        }

        res.json({
            status: "success",
            source: "MySQL Database",
            employee: rows[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Database error"
        });
    }
});

app.put("/api/employees/:ssn", async (req, res) => {
    try {
        const { ssn } = req.params;
        const { fname = null, lname = null, salary = null, dno = null } = req.body;

        const [result] = await db.execute(
            `UPDATE employee
             SET fname = ?, lname = ?, salary = ?, dno = ?
             WHERE ssn = ?`,
            [fname, lname, salary, dno, ssn]
        );

        if (result.affectedRows === 0) {
            const [rows] = await db.execute(
                "SELECT 1 FROM employee WHERE ssn = ?",
                [ssn]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }
        }

        res.json({
            success: true,
            message: "Employee fully updated using PUT"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

app.patch("/api/employees/:ssn", async (req, res) => {
    try {
        const { ssn } = req.params;
        const allowedFields = {
            fname: "fname",
            lname: "lname",
            salary: "salary",
            dno: "dno"
        };
        const updates = Object.entries(allowedFields)
            .filter(([field]) => Object.prototype.hasOwnProperty.call(req.body, field));

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update"
            });
        }

        for (const [field] of updates) {
            const value = req.body[field];
            if (field === "fname" || field === "lname") {
                if (typeof value !== "string" || value.trim() === "") {
                    return res.status(400).json({
                        success: false,
                        message: `${field} must be a non-empty string`
                    });
                }
            } else if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a valid non-negative number`
                });
            }
        }

        const assignments = updates.map(([field, column]) => `${column} = ?`).join(", ");
        const values = updates.map(([field]) => req.body[field]);
        const [result] = await db.execute(
            `UPDATE employee SET ${assignments} WHERE ssn = ?`,
            [...values, ssn]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        res.json({
            success: true,
            message: "Employee fields updated using PATCH"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

// Start Server
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
