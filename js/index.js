const GRADES = ["", "Not Achieved", "Achieved", "Merit", "Excellence"];

let allSubjects = {};

let currentSubject = null;

const savedSubjects = new Map();
// hidden area
const show = id => document.getElementById(id).classList.remove("hidden");
const hide = id => document.getElementById(id).classList.add("hidden");

hide("grade-input");

//saved subjects area
function renderSavedSubjects() {
    const count = savedSubjects.size;
    document.getElementById("saved-subjects-status").textContent = `Saved ${count} subject${count !== 1 ? "s" : ""}.`;

    if (count === 0) {
        document.getElementById("saved-subjects-list").innerHTML = "No subjects saved yet.";
        return;
    }

    document.getElementById("saved-subjects-list").innerHTML =
        Array.from(savedSubjects.entries()).map(([name, gradeData]) => `
            <div class="saved-subject-card">
                <div class="saved-subject-name">${name}</div>
                <table class="saved-standards-table">
                    <thead>
                        <tr><th>Standard</th><th>Grade</th></tr>
                    </thead>
                    <tbody>
                        ${gradeData.map(row => `
                            <tr>
                                <td>${row.standard}</td>
                                <td class="cell-grade grade-${row.grade || "none"}">${row.grade || "—"}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `).join("");
}

//course selction area
function renderSubjectGrid(subjects) {
    document.getElementById("subject-grid").innerHTML =
        Object.keys(subjects).map(name =>
            `<button class="card-subject" onclick="selectSubject('${name.replace(/'/g, "\\'")}')">${name}</button>`
        ).join("");
}

// standard grade input area after subject selection
function selectSubject(name) {
    currentSubject = name;
    document.getElementById("selected-subject").textContent = name;

    document.getElementById("tbody-grade-rows").innerHTML =
        allSubjects[name].standards.map(s => `
            <tr>
                <td>${s["Assessment-standard"]}</td>
                <td class="align-center">${s["Credits"]}</td>
                <td>${s["Description"]}</td>
                <td class="align-center"><span class="badge badge-${s["Internal-or-External"].toLowerCase()}">${s["Internal-or-External"]}</span></td>
                <td><select class="select-grade">
                    ${GRADES.map(g => `<option value="${g}">${g || "-- Not attempted --"}</option>`).join("")}
                </select></td>
            </tr>`
        ).join("");

    hide("subject-select"); show("grade-input");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function collectGrades() {
    const selects = document.querySelectorAll("#tbody-grade-rows .select-grade");
    return allSubjects[currentSubject].standards.map((s, i) => ({
        standard: s["Assessment-standard"],
        credits:  parseInt(s["Credits"], 10),
        type:     s["Internal-or-External"],
        grade:    selects[i].value,
    }));
}

document.getElementById("btn-change-subject").addEventListener("click", () => {
    hide("grade-input"); show("subject-select");
});

document.getElementById("btn-save-subject").addEventListener("click", () => {
    savedSubjects.set(currentSubject, collectGrades());
    renderSavedSubjects();
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
});

document.getElementById("btn-calculate").addEventListener("click", async () => {
    await Promise.all(
        Array.from(savedSubjects.entries()).map(([name, gradeData]) =>
            fetch("/calculate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ subjectName: name, gradeData }),
            })
        )
    );
    hide("grade-input");
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// load subjects data
fetch("json/subject.json")
    .then(r => r.json())
    .then(data => {
        allSubjects = data.ncea_level_3_standards;
        renderSubjectGrid(allSubjects);
        renderSavedSubjects();
    });
