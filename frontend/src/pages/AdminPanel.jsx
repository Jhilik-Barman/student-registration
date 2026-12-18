import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  getAdminStudents,
  updatePaymentStatus,
  getAdminColleges,
  addCollege,
  deleteCollege,
  updateStudentRecord,
} from "../utils/api";
import {
  validateEmail,
  validateFullName,
  validatePhone,
  validateRollNumber,
} from "../utils/validators";
import styles from "./AdminPanel.module.css";

const emptyEditForm = {
  fullName: "",
  collegeName: "",
  rollNumber: "",
  email: "",
  phone: "",
};

export default function AdminPanel({ onLogout }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [screenshotError, setScreenshotError] = useState(null);
  const [colleges, setColleges] = useState([]);
  const [collegeModalOpen, setCollegeModalOpen] = useState(false);
  const [collegeName, setCollegeName] = useState("");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeLoading, setCollegeLoading] = useState(false);
  const [collegeError, setCollegeError] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);
  const [editSuccess, setEditSuccess] = useState("");

  useEffect(() => {
    fetchStudents();
    fetchColleges();
  }, []);

  async function fetchColleges() {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      setCollegeError("Admin authentication required.");
      onLogout();
      return;
    }

    try {
      const data = await getAdminColleges(token);
      if (data.ok) {
        setColleges(data.data);
      } else {
        setCollegeError(data.message || "Unable to load institutes.");
        if (data.status === 401) onLogout();
      }
    } catch (err) {
      setCollegeError("Unable to load institutes.");
    }
  }

  async function handleAddCollege(e) {
    e.preventDefault();
    const name = collegeName.trim();
    if (name.length < 3) {
      setCollegeError("Name must be at least 3 characters.");
      return;
    }

    const token = localStorage.getItem("adminToken");
    if (!token) {
      setCollegeError("Admin authentication required.");
      onLogout();
      return;
    }

    setCollegeLoading(true);
    setCollegeError(null);
    try {
      const data = await addCollege(name, token);
      if (data.ok) {
        setColleges((prev) =>
          [...prev.filter((item) => item._id !== data.data._id), data.data]
            .sort((a, b) => a.name.localeCompare(b.name))
        );
        setCollegeName("");
      } else {
        setCollegeError(data.message || "Unable to add institute.");
        if (data.status === 401) onLogout();
      }
    } catch (err) {
      setCollegeError("Server error. Please try again.");
    } finally {
      setCollegeLoading(false);
    }
  }

  async function handleDeleteCollege(college) {
    if (!window.confirm(`Permanently remove "${college.name}"? Students will no longer see it.`)) return;

    const token = localStorage.getItem("adminToken");
    if (!token) {
      setCollegeError("Admin authentication required.");
      onLogout();
      return;
    }

    setCollegeLoading(true);
    setCollegeError(null);
    try {
      const data = await deleteCollege(college._id, token);
      if (data.ok) {
        setColleges((prev) => prev.filter((item) => item._id !== college._id));
      } else {
        setCollegeError(data.message || "Unable to remove institute.");
        if (data.status === 401) onLogout();
      }
    } catch (err) {
      setCollegeError("Server error. Please try again.");
    } finally {
      setCollegeLoading(false);
    }
  }

  async function fetchStudents() {
    setLoading(true);
    setError(null);
    const token = localStorage.getItem("adminToken");
    if (!token) {
      setError("Admin authentication required.");
      onLogout();
      return;
    }
    try {
      const data = await getAdminStudents(token);
      if (data.success) {
        setStudents(data.data);
      } else {
        setError(data.message || "Failed to load students");
        if (data.status === 401) {
          onLogout();
        }
      }
    } catch (err) {
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function openStudentEditor() {
    setEditingStudentId("");
    setEditForm(emptyEditForm);
    setEditError(null);
    setEditSuccess("");
    setEditModalOpen(true);
  }

  function handleEditStudentSelect(studentId) {
    setEditingStudentId(studentId);
    setEditError(null);
    setEditSuccess("");
    const student = students.find((item) => item._id === studentId);
    setEditForm(student ? {
      fullName: student.fullName || "",
      collegeName: student.collegeName || "",
      rollNumber: student.rollNumber || "",
      email: student.email || "",
      phone: student.phone || "",
    } : emptyEditForm);
  }

  async function handleEditStudentSubmit(e) {
    e.preventDefault();
    if (!editingStudentId) {
      setEditError("Please select a student.");
      return;
    }

    const normalizedForm = {
      fullName: editForm.fullName.trim(),
      collegeName: editForm.collegeName.trim(),
      rollNumber: editForm.rollNumber.trim(),
      email: editForm.email.trim().toLowerCase(),
      phone: editForm.phone.replace(/\s+/g, ""),
    };
    const validationErrors = [
      validateFullName(normalizedForm.fullName),
      normalizedForm.collegeName.length < 3
        ? "Institute name must be at least 3 characters."
        : normalizedForm.collegeName.length > 150
          ? "Institute name must not exceed 150 characters."
          : "",
      validateRollNumber(normalizedForm.rollNumber),
      validateEmail(normalizedForm.email),
      validatePhone(normalizedForm.phone),
    ].filter(Boolean);

    if (validationErrors.length > 0) {
      setEditError(validationErrors.join(". "));
      return;
    }

    const token = localStorage.getItem("adminToken");
    if (!token) {
      setEditError("Admin authentication required.");
      onLogout();
      return;
    }

    setEditLoading(true);
    setEditError(null);
    setEditSuccess("");
    try {
      const result = await updateStudentRecord(
        editingStudentId,
        normalizedForm,
        token
      );
      if (result.ok) {
        setStudents((prev) =>
          prev.map((student) =>
            student._id === editingStudentId ? result.data : student
          )
        );
        setSelectedStudent((prev) =>
          prev?._id === editingStudentId ? result.data : prev
        );
        setEditForm(normalizedForm);
        setEditSuccess("Student record updated successfully.");
      } else {
        setEditError(result.message || "Unable to update student record.");
        if (result.status === 401) onLogout();
      }
    } catch (err) {
      setEditError("Server error. Please try again.");
    } finally {
      setEditLoading(false);
    }
  }

  function handleViewNOC(studentId) {
    window.open(`/api/students/${studentId}/noc`, "_blank");
  }

  async function handleViewScreenshot(studentId) {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      setScreenshotError("Admin authentication required.");
      onLogout();
      return;
    }

    setScreenshotError(null);
    const screenshotWindow = window.open("", "_blank");
    if (!screenshotWindow) {
      setScreenshotError("Please allow pop-ups to view the payment screenshot.");
      return;
    }

    try {
      const response = await fetch(`/api/students/${studentId}/screenshot`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        screenshotWindow.close();
        setScreenshotError("Unable to load screenshot. Please refresh and try again.");
        if (response.status === 401) onLogout();
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      screenshotWindow.location.href = url;
    } catch (err) {
      screenshotWindow.close();
      setScreenshotError("Unable to load screenshot. Please try again.");
    }
  }

  async function handlePaymentAction(studentId, status) {
    setActionLoading(true);
    setScreenshotError(null);
    const token = localStorage.getItem("adminToken");
    if (!token) {
      setError("Admin authentication required.");
      onLogout();
      return;
    }

    try {
      const response = await updatePaymentStatus(studentId, status, token);
      if (response.success) {
        setStudents((prev) => prev.map((student) => student._id === studentId ? response.data : student));
        if (selectedStudent?._id === studentId) {
          setSelectedStudent(response.data);
        }
      } else {
        setScreenshotError(response.message || "Unable to update payment status.");
        if (response.status === 401) {
          onLogout();
        }
      }
    } catch (err) {
      setScreenshotError("Server error. Please try again.");
    } finally {
      setActionLoading(false);
    }
  }

  // ── filtered আগে define করা হচ্ছে ──
  const matchingStudents = students.filter((s) => {
    const studentMode = typeof s.mode === "string" ? s.mode.trim().toLowerCase() : "";
    const matchesFilter =
      filter === "all" ||
      (filter === "online" && studentMode === "online") ||
      (filter === "offline" && studentMode === "offline");

    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.includes(search) ||
      (s.rollNumber && s.rollNumber.toLowerCase().includes(search.toLowerCase())) ||
      (s.collegeName && s.collegeName.toLowerCase().includes(search.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const filtered = search.trim()
    ? [...matchingStudents].sort((a, b) =>
        (a.fullName || "").localeCompare(b.fullName || "", undefined, { sensitivity: "base" })
      )
    : matchingStudents;

  const visibleColleges = colleges
    .filter((college) =>
      college.name.toLowerCase().includes(collegeSearch.trim().toLowerCase())
    )
    .sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );

  // ── filtered এর পরে define করা হচ্ছে ──
  function handleDownloadExcel() {
    const rows = filtered.map((s, i) => ({
      "#": i + 1,
      "Full Name": s.fullName,
      "Institute Name": s.collegeName,
      "Roll Number": s.rollNumber || "—",
      "Email": s.email,
      "Phone": s.phone,
      "Stream": s.stream || "—",
      "Course": s.courseName || "—",
      "Fee (₹)": s.fee || "—",
      "Mode": s.mode || "—",
      "NOC Uploaded": s.nocFileName ? "Yes" : "No",
      "Registered At": new Date(s.createdAt).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);

    const colWidths = Object.keys(rows[0] || {}).map((key) => ({
      wch: Math.max(key.length, ...rows.map((r) => String(r[key] ?? "").length)) + 2,
    }));
    worksheet["!cols"] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

    const fileName = `students_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>🎓 Admin Panel</h1>
          <p className={styles.subtitle}>Total Students: <strong>{students.length}</strong></p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className={styles.editStudentBtn}
            onClick={openStudentEditor}
            disabled={loading || students.length === 0}
          >
            Edit Student Records
          </button>
          <button
            className={styles.collegeBtn}
            onClick={() => {
              setCollegeError(null);
              setCollegeModalOpen(true);
            }}
          >
            + Add Institute
          </button>
          <button
            className={styles.excelBtn}
            onClick={handleDownloadExcel}
            disabled={filtered.length === 0}
          >
            Download Excel{filtered.length !== students.length ? ` (${filtered.length})` : ""}
          </button>
          <button className={styles.refreshBtn} onClick={fetchStudents}> Refresh</button>
          <button className={styles.logoutBtn} onClick={onLogout}> Logout</button>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.controls}>
        <input
          className={styles.search}
          type="text"
          placeholder="Search by name, email, phone, roll no, or institute..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className={styles.filters}>
          {["all", "online", "offline"].map((f) => (
            <button
              key={f}
              className={`${styles.filterBtn} ${filter === f ? styles.activeFilter : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "online" ? "💻 Online" : "🏢 Offline"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading && <div className={styles.loading}>Loading students...</div>}
      {error && <div className={styles.error}>{error}</div>}
      {screenshotError && <div className={styles.error} role="alert">{screenshotError}</div>}

      {!loading && !error && filtered.length === 0 && (
        <div className={styles.empty}>No students found.</div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Institute Name</th>
                <th>Roll No.</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Stream</th>
                <th>Course</th>
                <th>Fee</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => (
                <tr key={s._id}>
                  <td>{i + 1}</td>
                  <td className={styles.nameCell}>{s.fullName}</td>
                  <td>{s.collegeName}</td>
                  <td>{s.rollNumber}</td>
                  <td>{s.email}</td>
                  <td>{s.phone}</td>
                  <td>{s.stream || "—"}</td>
                  <td>{s.courseName || "—"}</td>
                  <td>{s.fee ? `₹${s.fee}` : "—"}</td>
                  <td>
                    {s.mode ? (
                      <span className={`${styles.modeBadge} ${s.mode === "online" ? styles.online : styles.offline}`}>
                        {s.mode === "online" ? "💻 Online" : "🏢 Offline"}
                      </span>
                    ) : "—"}
                  </td>
                  <td>
                    <span className={`${styles.paymentBadge} ${s.paymentStatus === "Successful" ? styles.success : s.paymentStatus === "Rejected" ? styles.rejected : s.paymentStatus === "Pending" ? styles.pending : styles.notSubmitted}`}>
                      {s.paymentStatus || "Not Submitted"}
                    </span>
                  </td>
                  <td className={styles.actionCell}>
                    {s.screenshotPath ? (
                      <button className={styles.screenshotBtn} onClick={() => handleViewScreenshot(s._id)}>
                        View Screenshot
                      </button>
                    ) : "—"}
                    <button className={styles.detailBtn} onClick={() => setSelectedStudent(s)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editModalOpen && (
        <div className={styles.overlay} onClick={() => setEditModalOpen(false)}>
          <div
            className={`${styles.modal} ${styles.editModal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.closeBtn}
              onClick={() => setEditModalOpen(false)}
              aria-label="Close student editor"
            >
              ✕
            </button>
            <h2 className={styles.modalTitle}>Edit Student Records</h2>

            <div className={styles.editField}>
              <label className={styles.editLabel} htmlFor="editStudent">
                Select Student
              </label>
              <select
                id="editStudent"
                className={styles.editInput}
                value={editingStudentId}
                onChange={(e) => handleEditStudentSelect(e.target.value)}
              >
                <option value="">-- Choose a student --</option>
                {[...students]
                  .sort((a, b) =>
                    (a.fullName || "").localeCompare(
                      b.fullName || "",
                      undefined,
                      { sensitivity: "base" }
                    )
                  )
                  .map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.fullName} — {student.email}
                    </option>
                  ))}
              </select>
            </div>

            {editingStudentId && (
              <form className={styles.editForm} onSubmit={handleEditStudentSubmit}>
                <div className={styles.editFormGrid}>
                  <div className={styles.editField}>
                    <label className={styles.editLabel} htmlFor="editFullName">Full Name</label>
                    <input
                      id="editFullName"
                      className={styles.editInput}
                      name="fullName"
                      value={editForm.fullName}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, fullName: e.target.value }))}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className={styles.editField}>
                    <label className={styles.editLabel} htmlFor="editCollegeName">Institute Name</label>
                    <input
                      id="editCollegeName"
                      className={styles.editInput}
                      name="collegeName"
                      value={editForm.collegeName}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, collegeName: e.target.value }))}
                      maxLength={150}
                      required
                    />
                  </div>
                  <div className={styles.editField}>
                    <label className={styles.editLabel} htmlFor="editRollNumber">Roll Number</label>
                    <input
                      id="editRollNumber"
                      className={styles.editInput}
                      name="rollNumber"
                      value={editForm.rollNumber}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, rollNumber: e.target.value }))}
                      maxLength={20}
                      required
                    />
                  </div>
                  <div className={styles.editField}>
                    <label className={styles.editLabel} htmlFor="editEmail">Email</label>
                    <input
                      id="editEmail"
                      className={styles.editInput}
                      name="email"
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className={styles.editField}>
                    <label className={styles.editLabel} htmlFor="editPhone">Phone</label>
                    <input
                      id="editPhone"
                      className={styles.editInput}
                      name="phone"
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                      maxLength={10}
                      required
                    />
                  </div>
                </div>

                {editError && <div className={styles.error} role="alert">{editError}</div>}
                {editSuccess && <div className={styles.editSuccess} role="status">{editSuccess}</div>}

                <button
                  type="submit"
                  className={styles.editSubmit}
                  disabled={editLoading}
                >
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </form>
            )}

            {!editingStudentId && editError && (
              <div className={styles.error} role="alert">{editError}</div>
            )}
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className={styles.overlay} onClick={() => setSelectedStudent(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeBtn} onClick={() => setSelectedStudent(null)}>✕</button>
            <h2 className={styles.modalTitle}>Student Details</h2>
            <div className={styles.modalRows}>
              {[
                ["Full Name", selectedStudent.fullName],
                ["Institute Name", selectedStudent.collegeName],
                ["Roll Number", selectedStudent.rollNumber],
                ["Email", selectedStudent.email],
                ["Phone", selectedStudent.phone],
                ["Stream", selectedStudent.stream || "—"],
                ["Course", selectedStudent.courseName || "—"],
                ["Fee", selectedStudent.fee ? `₹${selectedStudent.fee}/-` : "—"],
                ["Mode", selectedStudent.mode || "—"],
                ["Payment Status", selectedStudent.paymentStatus || "Not Submitted"],
                ["Payment Submitted", selectedStudent.paymentSubmittedAt ? new Date(selectedStudent.paymentSubmittedAt).toLocaleString() : "—"],
                ["Reviewed At", selectedStudent.paymentReviewedAt ? new Date(selectedStudent.paymentReviewedAt).toLocaleString() : "—"],
                ["NOC File", selectedStudent.nocFileName || "Not uploaded"],
                ["Registered", new Date(selectedStudent.createdAt).toLocaleString()],
              ].map(([label, value]) => (
                <div key={label} className={styles.modalRow}>
                  <span className={styles.modalLabel}>{label}</span>
                  <span className={styles.modalValue}>{value}</span>
                </div>
              ))}
            </div>
            {selectedStudent.nocFileName && (
              <button className={styles.downloadBtn} onClick={() => handleViewNOC(selectedStudent._id)}>
                 View / Download NOC
              </button>
            )}

            {selectedStudent.screenshotPath && (
              <button className={styles.screenshotBtn} onClick={() => handleViewScreenshot(selectedStudent._id)}>
                View Payment Screenshot
              </button>
            )}

            <div className={styles.modalActions}>
              <button
                className={styles.approveBtn}
                disabled={actionLoading || selectedStudent.paymentStatus === "Successful"}
                onClick={() => handlePaymentAction(selectedStudent._id, "Successful")}
              >
                Approve
              </button>
              <button
                className={styles.rejectBtn}
                disabled={actionLoading || selectedStudent.paymentStatus === "Rejected"}
                onClick={() => handlePaymentAction(selectedStudent._id, "Rejected")}
              >
                Reject
              </button>
            </div>
            {screenshotError && <div className={styles.error}>{screenshotError}</div>}
          </div>
        </div>
      )}

      {collegeModalOpen && (
        <div className={styles.overlay} onClick={() => setCollegeModalOpen(false)}>
          <div
            className={`${styles.modal} ${styles.collegeModal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.closeBtn}
              onClick={() => setCollegeModalOpen(false)}
              aria-label="Close college manager"
            >
              ✕
            </button>
            <h2 className={styles.modalTitle}>Manage Institutes</h2>

            <form className={styles.collegeForm} onSubmit={handleAddCollege}>
              <input
                className={styles.collegeInput}
                type="text"
                value={collegeName}
                onChange={(e) => {
                  setCollegeName(e.target.value);
                  setCollegeError(null);
                }}
                placeholder="Enter institute name"
                minLength={3}
                maxLength={150}
                autoFocus
              />
              <button
                className={styles.collegeSubmit}
                type="submit"
                disabled={collegeLoading}
              >
                {collegeLoading ? "Saving..." : "Add"}
              </button>
            </form>

            {collegeError && (
              <div className={styles.error} role="alert">{collegeError}</div>
            )}

            <div className={styles.collegeList}>
              <input
                className={styles.collegeSearch}
                type="search"
                value={collegeSearch}
                onChange={(e) => setCollegeSearch(e.target.value)}
                placeholder="Search institutes..."
                aria-label="Search institutes"
              />
              {colleges.length === 0 ? (
                <div className={styles.empty}>No institutes added yet.</div>
              ) : visibleColleges.length === 0 ? (
                <div className={styles.empty}>No matching names found.</div>
              ) : (
                visibleColleges.map((college) => (
                  <div className={styles.collegeListItem} key={college._id}>
                    <span className={styles.collegeName}>{college.name}</span>
                    <button
                      className={styles.collegeRemove}
                      type="button"
                      disabled={collegeLoading}
                      onClick={() => handleDeleteCollege(college)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}