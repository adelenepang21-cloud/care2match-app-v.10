const caregiverBtn = document.getElementById("caregiverBtn");
const familyBtn = document.getElementById("familyBtn");

if (caregiverBtn) {
  caregiverBtn.addEventListener("click", () => {
    localStorage.setItem("selectedRole", "caregiver");
    window.location.href = "signup-caregiver.html";
  });
}

if (familyBtn) {
  familyBtn.addEventListener("click", () => {
    localStorage.setItem("selectedRole", "family");
    window.location.href = "signup-family.html";
  });
}