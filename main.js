const socket = io('http://localhost:5000');

let presentCount = 0;
let lateCount = 0;
let totalCount = 0;
let scanCounter = 0;

function updateCounters(newStatus) {
    totalCount++;


    if (newStatus === 'Present') {
        presentCount++;
    } else if (newStatus === 'Out') {
        if (presentCount > 0) presentCount--;
    }

    document.getElementById('presentCount').innerText = presentCount;
    document.getElementById('totalCount').innerText = totalCount;
}

function addStudentToTable(student) {
    const tableBody = document.getElementById('attendanceTableBody');

    const rowId = `student-${student.universityId}`;
    let existingRow = document.getElementById(rowId);


    let badgeClass = student.status === 'Present' ? 'bg-success' : 'bg-danger';

    if (existingRow) {

        existingRow.cells[3].innerText = student.time;
        existingRow.cells[4].innerHTML = `<span class="badge ${badgeClass}">${student.status}</span>`; // تحديث الحالة


        tableBody.prepend(existingRow);
    } else {

        scanCounter++;
        const row = `
            <tr id="${rowId}">
                <td><b>${scanCounter}</b></td>
                <td>${student.name}</td>
                <td>${student.universityId}</td>
                <td>${student.time}</td>
                <td><span class="badge ${badgeClass}">${student.status}</span></td>
            </tr>
        `;
        tableBody.insertAdjacentHTML('afterbegin', row);
    }

    updateCounters(student.status);
}

document.getElementById('attendanceTableBody').innerHTML = '';

socket.on('new_attendance', (studentData) => {
    console.log("New scan received!", studentData);
    addStudentToTable(studentData);
});

// ---------------------------------------------

document.getElementById('exportBtn').addEventListener('click', function () {
    let table = document.querySelector(".table");
    let rows = table.querySelectorAll("tr");
    let csvContent = "\uFEFF";

    rows.forEach(function (row) {
        let rowData = [];
        let cols = row.querySelectorAll("td, th");

        cols.forEach(function (col) {
            rowData.push('"' + col.innerText.trim() + '"');
        });

        csvContent += rowData.join(",") + "\n";
    });

    let blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    let link = document.createElement("a");
    let url = URL.createObjectURL(blob);

    let date = new Date().toISOString().split('T')[0];
    link.setAttribute("href", url);
    link.setAttribute("download", `Attendance_Log_${date}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});