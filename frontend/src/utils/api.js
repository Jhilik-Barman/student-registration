const API_BASE = "/api";

export async function getColleges() {
  const response = await fetch(`${API_BASE}/colleges`);
  const result = await response.json();
  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}

export async function getAdminColleges(token) {
  const response = await fetch(`${API_BASE}/colleges/admin/all`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  return { ok: response.ok, status: response.status, ...result };
}

export async function addCollege(name, token) {
  const response = await fetch(`${API_BASE}/colleges`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });
  const result = await response.json();
  return { ok: response.ok, status: response.status, ...result };
}

export async function deleteCollege(id, token) {
  const response = await fetch(`${API_BASE}/colleges/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json();
  return { ok: response.ok, status: response.status, ...result };
}

// ======================================================
// Register Student
// If email already exists, backend will return
// the existing student.
// ======================================================

export async function registerStudent(data) {
  const response = await fetch(`${API_BASE}/students`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  return {
    ok: response.ok,
    data: result.data,
    message: result.message,
    errors: result.errors,
    existing: result.existing,
  };
}

// ======================================================
// Get Student By Email
// Used to load previous registration data
// ======================================================

export async function getStudentByEmail(email) {
  const response = await fetch(
    `${API_BASE}/students/by-email/${encodeURIComponent(email)}`
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    data: result.data,
    message: result.message,
  };
}

// ======================================================
// Select Course
// ======================================================

export async function selectCourse(studentId, courseData) {
  const response = await fetch(
    `${API_BASE}/students/${studentId}/course`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(courseData),
    }
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}

// ======================================================
// Save Internship Mode
// ======================================================

export async function saveStudentMode(studentId, mode) {
  const response = await fetch(
    `${API_BASE}/students/${studentId}/mode`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ mode }),
    }
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}

// ======================================================
// Confirm Payment
// ======================================================

export async function confirmPayment(studentId, formData) {
  const response = await fetch(
    `${API_BASE}/students/${studentId}/payment-confirm`,
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}

// ======================================================
// Get All Students - Admin
// ======================================================

export async function getAdminStudents(token) {
  const response = await fetch(
    `${API_BASE}/students`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}

export async function updateStudentRecord(studentId, studentData, token) {
  const response = await fetch(`${API_BASE}/students/${studentId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(studentData),
  });
  const result = await response.json();
  return { ok: response.ok, status: response.status, ...result };
}

// ======================================================
// Update Payment Status - Admin
// ======================================================

export async function updatePaymentStatus(
  studentId,
  status,
  token
) {
  const response = await fetch(
    `${API_BASE}/students/${studentId}/payment-status`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    }
  );

  const result = await response.json();

  return {
    ok: response.ok,
    status: response.status,
    ...result,
  };
}
