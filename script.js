const STORAGE_KEY = "attendanceMarker.students.v1";
const ATTENDANCE_KEY = "attendanceMarker.records.v1";

let students = load(STORAGE_KEY, []);
let attendance = load(ATTENDANCE_KEY, {});
let selectedMonth = new Date();
let selectedDate = new Date();

const $ = (id) => document.getElementById(id);
const studentDialog = $("studentDialog");
const studentListDialog = $("studentListDialog");

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(attendance));
}
function pad(n) { return String(n).padStart(2, "0"); }
function dateKey(date) { return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`; }
function monthKey(date) { return `${date.getFullYear()}-${pad(date.getMonth()+1)}`; }
function dateFromInput(value) { const [y,m,d] = value.split("-").map(Number); return new Date(y,m-1,d); }
function monthName(date) { return date.toLocaleDateString("en-IN", {month:"long", year:"numeric"}); }
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function recordFor(studentId, date) { return attendance[dateKey(date)]?.[studentId] || ""; }
function setRecord(studentId, date, status) {
  const key = dateKey(date);
  if (!attendance[key]) attendance[key] = {};
  if (status) attendance[key][studentId] = status;
  else delete attendance[key][studentId];
  save();
  render();
}
function feeClass(status) { return status === "Paid" ? "Paid" : status === "Part-paid" ? "Part-paid" : "Pending"; }

function render() {
  $("monthPicker").value = monthKey(selectedMonth);
  $("attendanceDate").value = dateKey(selectedDate);
  $("todayLabel").textContent = new Date().toLocaleDateString("en-IN", {weekday:"short", day:"numeric", month:"short", year:"numeric"});
  renderStats();
  renderRegister();
  renderDailySummary();
}
function renderStats() {
  const today = dateKey(new Date());
  const todays = attendance[today] || {};
  $("totalStudents").textContent = students.length;
  $("presentToday").textContent = students.filter(s => todays[s.id] === "P").length;
  $("absentToday").textContent = students.filter(s => todays[s.id] === "A").length;
  $("feesPending").textContent = students.filter(s => s.feeStatus !== "Paid").length;
}
function filteredStudents() {
  const query = $("studentSearch").value.trim().toLowerCase();
  const filter = $("studentFilter").value;
  return students.filter(s => {
    const matchesQuery = !query || s.name.toLowerCase().includes(query) || (s.phone || "").toLowerCase().includes(query);
    const status = recordFor(s.id, selectedDate);
    const matchesFilter = filter === "all" ||
      (filter === "unmarked" && !status) ||
      (["P","A","L","H"].includes(filter) && status === filter) ||
      (filter === "fee-pending" && s.feeStatus !== "Paid");
    return matchesQuery && matchesFilter;
  });
}
function renderDailySummary() {
  const counts = {P:0,A:0,L:0,H:0,unmarked:0};
  students.forEach(s => { const status=recordFor(s.id,selectedDate); counts[status || "unmarked"]++; });
  $("dailySummary").innerHTML = `
    <span class="summary-chip">Date: <strong>${selectedDate.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</strong></span>
    <span class="summary-chip good">Present <strong>${counts.P}</strong></span>
    <span class="summary-chip bad">Absent <strong>${counts.A}</strong></span>
    <span class="summary-chip warn">Leave <strong>${counts.L}</strong></span>
    <span class="summary-chip">Not marked <strong>${counts.unmarked}</strong></span>`;
}
function renderRegister() {
  const year = selectedMonth.getFullYear();
  const month = selectedMonth.getMonth();
  const days = new Date(year, month+1, 0).getDate();
  const head = $("registerHead");
  const body = $("registerBody");
  const visibleStudents = filteredStudents();
  $("emptyState").hidden = students.length !== 0;
  head.innerHTML = `<tr><th class="sno">S.No</th><th>Student name</th><th class="phone">Parent phone</th><th class="fee-cell">Fee status</th>${Array.from({length:days},(_,i)=>`<th>${pad(i+1)}</th>`).join("")}<th>Actions</th></tr>`;
  body.innerHTML = visibleStudents.map((s) => {
    const originalIndex = students.findIndex(item => item.id === s.id);
    const dates = Array.from({length:days},(_,i) => {
      const d = new Date(year,month,i+1);
      const status = recordFor(s.id,d);
      const cls = status || "empty";
      return `<td><select class="status-select ${cls}" data-student="${s.id}" data-date="${dateKey(d)}" aria-label="Attendance for ${escapeHTML(s.name)} on ${dateKey(d)}">
        <option value="" ${!status?"selected":""}>—</option>
        <option value="P" ${status==="P"?"selected":""}>P</option>
        <option value="A" ${status==="A"?"selected":""}>A</option>
        <option value="L" ${status==="L"?"selected":""}>L</option>
        <option value="H" ${status==="H"?"selected":""}>H</option>
      </select></td>`;
    }).join("");
    return `<tr><td class="sno">${originalIndex+1}</td><td><span class="student-name">${escapeHTML(s.name)}</span><span class="subtext">${escapeHTML(s.studentClass || "Class not set")}</span></td><td class="phone">${escapeHTML(s.phone || "—")}</td><td class="fee-cell"><span class="fee-pill ${feeClass(s.feeStatus)}">${escapeHTML(s.feeStatus || "Pending")}</span></td>${dates}<td><div class="row-actions"><button class="mini-action edit-student" data-id="${s.id}" title="Edit student" aria-label="Edit ${escapeHTML(s.name)}">✎</button><button class="mini-action delete-student" data-id="${s.id}" title="Delete student" aria-label="Delete ${escapeHTML(s.name)}">⌫</button></div></td></tr>`;
  }).join("");
  if (students.length && !visibleStudents.length) {
    body.innerHTML = `<tr><td colspan="${days+5}" class="no-results">No students match this search or filter.</td></tr>`;
  }
  $("registerCount").textContent = `Showing ${visibleStudents.length} of ${students.length} student${students.length===1?"":"s"} · ${monthName(selectedMonth)}`;
}
function showToast(message) {
  const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>toast.classList.remove("show"),2300);
}
function openAddStudent(student=null) {
  $("studentForm").reset();
  $("studentId").value = student?.id || "";
  $("dialogTitle").textContent = student ? "Edit student" : "Add student";
  $("studentName").value = student?.name || "";
  $("studentPhone").value = student?.phone || "";
  $("studentClass").value = student?.studentClass || "";
  $("studentFee").value = student?.fee ?? "";
  $("studentFeeStatus").value = student?.feeStatus || "Pending";
  studentListDialog.close();
  studentDialog.showModal();
  $("studentName").focus();
}
function openStudentList() {
  renderStudentList();
  studentListDialog.showModal();
}
function renderStudentList() {
  $("studentList").innerHTML = students.length ? students.map((s,i)=>`
    <div class="student-list-row">
      <div><strong>${i+1}. ${escapeHTML(s.name)}</strong><small>${escapeHTML(s.phone || "No phone")} · ${escapeHTML(s.studentClass || "Class not set")}</small></div>
      <div class="row-actions"><button class="mini-action edit-student" data-id="${s.id}" title="Edit">✎</button><button class="mini-action delete-student" data-id="${s.id}" title="Delete">⌫</button></div>
    </div>`).join("") : `<p class="muted">No students yet. Add your first student.</p>`;
}
function editStudent(id) {
  const student = students.find(s=>s.id===id);
  if (student) openAddStudent(student);
}
function deleteStudent(id) {
  const student = students.find(s=>s.id===id);
  if (!student || !confirm(`Delete ${student.name} from this register? Their attendance history will also be removed.`)) return;
  students = students.filter(s=>s.id!==id);
  Object.keys(attendance).forEach(k=>{ delete attendance[k][id]; });
  save(); render(); renderStudentList(); showToast("Student deleted.");
}
function bulkMark(status) {
  if (!students.length) { showToast("Add students before marking attendance."); return; }
  const label = {P:"present",A:"absent",L:"on leave"}[status];
  if (!confirm(`Mark all ${students.length} students as ${label} on ${dateKey(selectedDate)}?`)) return;
  if (!attendance[dateKey(selectedDate)]) attendance[dateKey(selectedDate)]={};
  students.forEach(s=>{ attendance[dateKey(selectedDate)][s.id]=status; });
  save(); render(); showToast(`All students marked ${label}.`);
}
function exportCSV() {
  const year=selectedMonth.getFullYear(), month=selectedMonth.getMonth(), days=new Date(year,month+1,0).getDate();
  const rows=[["S.No","Student name","Parent phone","Class","Monthly fee","Fee status",...Array.from({length:days},(_,i)=>pad(i+1))]];
  students.forEach((s,i)=>rows.push([i+1,s.name,s.phone||"",s.studentClass||"",s.fee||"",s.feeStatus||"Pending",...Array.from({length:days},(_,d)=>recordFor(s.id,new Date(year,month,d+1)))]));
  const csv=rows.map(row=>row.map(value=>`"${String(value??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const url=URL.createObjectURL(blob), link=document.createElement("a");
  link.href=url; link.download=`attendance-${monthKey(selectedMonth)}.csv`; link.click(); URL.revokeObjectURL(url);
  showToast("Monthly register exported as CSV.");
}

$("addStudentBtn").addEventListener("click",()=>openAddStudent());
$("emptyAddBtn").addEventListener("click",()=>openAddStudent());
$("manageStudentsBtn").addEventListener("click",openStudentList);
$("listAddStudent").addEventListener("click",()=>openAddStudent());
$("closeDialog").addEventListener("click",()=>studentDialog.close());
$("cancelDialog").addEventListener("click",()=>studentDialog.close());
$("closeListDialog").addEventListener("click",()=>studentListDialog.close());

$("studentForm").addEventListener("submit",event=>{
  event.preventDefault();
  const id = $("studentId").value || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  const existing = students.find(s=>s.id===id);
  const phone = $("studentPhone").value.trim();
  if (phone && !/^[+()\d\s-]{7,15}$/.test(phone)) { showToast("Please enter a valid phone number."); $("studentPhone").focus(); return; }
  const student = {
    id, name:$("studentName").value.trim(), phone,
    studentClass:$("studentClass").value.trim(), fee:$("studentFee").value,
    feeStatus:$("studentFeeStatus").value
  };
  if (!student.name) return;
  if (existing) students = students.map(s=>s.id===id?student:s);
  else students.push(student);
  save(); studentDialog.close(); render(); showToast(existing?"Student details updated.":"Student added successfully.");
});

$("monthPicker").addEventListener("change",e=>{
  if (!e.target.value) return;
  const [y,m] = e.target.value.split("-").map(Number);
  selectedMonth = new Date(y,m-1,1);
  selectedDate = new Date(y,m-1,Math.min(selectedDate.getDate(),new Date(y,m,0).getDate()));
  render();
});
$("prevMonth").addEventListener("click",()=>{
  selectedMonth = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()-1,1);
  selectedDate = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth(),Math.min(selectedDate.getDate(),new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()+1,0).getDate()));
  render();
});
$("nextMonth").addEventListener("click",()=>{
  selectedMonth = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()+1,1);
  selectedDate = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth(),Math.min(selectedDate.getDate(),new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()+1,0).getDate()));
  render();
});
$("attendanceDate").addEventListener("change",e=>{
  if (!e.target.value) return;
  selectedDate = dateFromInput(e.target.value);
  selectedMonth = new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1);
  render();
});
$("todayBtn").addEventListener("click",()=>{ selectedDate=new Date(); selectedMonth=new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1); render(); });
$("studentSearch").addEventListener("input",renderRegister);
$("studentFilter").addEventListener("change",renderRegister);
$("exportCsvBtn").addEventListener("click",exportCSV);

$("registerBody").addEventListener("change",e=>{
  if (!e.target.matches(".status-select")) return;
  const d = dateFromInput(e.target.dataset.date);
  setRecord(e.target.dataset.student,d,e.target.value);
  showToast("Attendance saved.");
});
$("registerBody").addEventListener("click",e=>{
  const edit = e.target.closest(".edit-student");
  const del = e.target.closest(".delete-student");
  if (edit) editStudent(edit.dataset.id);
  if (del) deleteStudent(del.dataset.id);
});
$("studentList").addEventListener("click",e=>{
  const edit = e.target.closest(".edit-student");
  const del = e.target.closest(".delete-student");
  if (edit) editStudent(edit.dataset.id);
  if (del) deleteStudent(del.dataset.id);
});
$("markAllPresent").addEventListener("click",()=>bulkMark("P"));
$("markAllAbsent").addEventListener("click",()=>bulkMark("A"));
$("markAllLeave").addEventListener("click",()=>bulkMark("L"));

render();
