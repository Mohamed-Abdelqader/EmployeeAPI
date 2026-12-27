
async function sendRequest(endpoint) {

    const ssn = document.getElementById("ssn").value;

    const result = document.getElementById("employeeResult");
    const status = document.getElementById("status");
    const rawResponse = document.getElementById("rawResponse");

    const buttons = document.querySelectorAll("button");

    if (!ssn || Number(ssn) <= 0) {
        alert("Please enter a valid SSN");
        return;
    }

    buttons.forEach(button => button.disabled = true);

    status.textContent = "Loading...";
    status.className = "status";

    result.innerHTML = "<p>Loading employee data...</p>";
    rawResponse.classList.add("hidden");

    try {

        const response = await fetch(endpoint, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                ssn: Number(ssn)
            })

        });

        const data = await response.json();

        status.textContent = `HTTP ${response.status}`;

        status.className = response.ok
            ? "status success"
            : "status error";

        if (data.employee) {

            const employee = data.employee;

            result.innerHTML = `
                <table class="result-table">

                    <tr>
                        <th>First Name</th>
                        <td>${employee.fname}</td>
                    </tr>

                    <tr>
                        <th>Last Name</th>
                        <td>${employee.lname}</td>
                    </tr>

                    <tr>
                        <th>SSN</th>
                        <td>${employee.ssn}</td>
                    </tr>

                    <tr>
                        <th>Salary</th>
                        <td>${employee.salary}</td>
                    </tr>

                    <tr>
                        <th>Department</th>
                        <td>${employee.dno ?? "N/A"}</td>
                    </tr>

                    <tr>
                        <th>Data Source</th>
                        <td>${data.source}</td>
                    </tr>

                </table>
            `;

        } else {

            result.textContent = data.message || "No employee found.";

        }

        rawResponse.textContent =
            JSON.stringify(data, null, 4);

        rawResponse.classList.remove("hidden");

    } catch (error) {

        status.textContent = "Request Failed";
        status.className = "status error";

        result.textContent = error.message;

    } finally {

        buttons.forEach(button => button.disabled = false);

    }

}


function getWrongData() {

    sendRequest("/api/employees/wrong");

}


function getCorrectData() {

    sendRequest("/api/employees/correct");

}

function getUpdateData(method) {
    const fields = {
        fname: document.getElementById("fname").value.trim(),
        lname: document.getElementById("lname").value.trim(),
        salary: document.getElementById("salary").value.trim(),
        dno: document.getElementById("dno").value.trim()
    };

    const employeeData = {};
    if (fields.fname || method === "PUT") employeeData.fname = fields.fname || null;
    if (fields.lname || method === "PUT") employeeData.lname = fields.lname || null;

    for (const field of ["salary", "dno"]) {
        if (fields[field] !== "") {
            const value = Number(fields[field]);
            if (!Number.isFinite(value) || value < 0) {
                alert(`${field === "dno" ? "Department" : "Salary"} must be a valid non-negative number.`);
                return null;
            }
            employeeData[field] = value;
        } else if (method === "PUT") {
            employeeData[field] = null;
        }
    }

    if (method === "PATCH" && Object.keys(employeeData).length === 0) {
        alert("Enter at least one field to update with PATCH.");
        return null;
    }

    return employeeData;
}

async function sendUpdateRequest(method) {
    const ssn = document.getElementById("ssn").value.trim();
    const status = document.getElementById("status");
    const result = document.getElementById("employeeResult");
    const rawResponse = document.getElementById("rawResponse");
    const buttons = document.querySelectorAll("button");

    if (!ssn || !Number.isFinite(Number(ssn)) || Number(ssn) <= 0) {
        alert("Please enter a valid SSN");
        return;
    }

    const employeeData = getUpdateData(method);
    if (!employeeData) {
        return;
    }

    buttons.forEach(button => button.disabled = true);
    status.textContent = `Sending ${method} request...`;
    status.className = "status";
    result.textContent = `Updating employee using ${method}...`;
    rawResponse.classList.add("hidden");

    try {
        const response = await fetch(`/api/employees/${encodeURIComponent(ssn)}`, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(employeeData)
        });

        const data = await response.json();

        status.textContent = `HTTP ${response.status}`;
        status.className = response.ok ? "status success" : "status error";
        result.textContent = data.message || (response.ok ? "Update completed." : "Update failed.");
        rawResponse.textContent = JSON.stringify(data, null, 4);
        rawResponse.classList.remove("hidden");
    } catch (error) {
        status.textContent = "Request Failed";
        status.className = "status error";
        result.textContent = error.message;
    } finally {
        buttons.forEach(button => button.disabled = false);
    }
}

async function updateEmployeePUT() {
    await sendUpdateRequest("PUT");
}

async function updateEmployeePATCH() {
    await sendUpdateRequest("PATCH");
}