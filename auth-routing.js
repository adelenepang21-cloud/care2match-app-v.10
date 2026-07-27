async function routeToDashboardFromBrand(supabaseClient) {
  const {
    data: { user },
    error: userError
  } = await supabaseClient.auth.getUser();

  if (userError || !user) {
    window.location.href = "login.html";
    return;
  }

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    window.location.href = "login.html";
    return;
  }

  if (profile.role === "caregiver") {
    window.location.href = "dashboard-caregiver.html";
  } else if (profile.role === "family") {
    window.location.href = "dashboard-family.html";
  } else {
    window.location.href = "login.html";
  }
}

function setupBrandLinkRouting(supabaseClient) {
  const brandLink = document.getElementById("brandLink");
  if (!brandLink) return;

  brandLink.addEventListener("click", function (event) {
    event.preventDefault();
    routeToDashboardFromBrand(supabaseClient);
  });
}