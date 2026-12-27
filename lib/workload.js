export function validateWorkload(workload) {
  const errors = {};

  if (typeof workload.name !== "string" || workload.name.trim() === "") {
    errors.name = "Enter a workload name.";
  } else if (workload.name.trim().length > 80) {
    errors.name = "Workload name must be 80 characters or fewer.";
  }

  if (!isNumericInput(workload.users) || !Number.isInteger(Number(workload.users)) || Number(workload.users) < 1) {
    errors.users = "Enter a whole number of users greater than zero.";
  }

  if (!Array.isArray(workload.hourlyRps) || workload.hourlyRps.length !== 24) {
    errors.hourlyRps = "Enter exactly 24 hourly request rates.";
  } else if (workload.hourlyRps.some((value) => !isNonNegativeNumber(value))) {
    errors.hourlyRps = "Each hourly request rate must be a non-negative number.";
  }

  if (!isNonNegativeNumber(workload.storageGb)) {
    errors.storageGb = "Storage must be a non-negative number.";
  }

  if (!isNonNegativeNumber(workload.dataOutGb)) {
    errors.dataOutGb = "Monthly data transfer must be a non-negative number.";
  }

  for (const field of ["osControlNeeded", "dataMustStayOnCampus", "sharedByOrganisations"]) {
    if (typeof workload[field] !== "boolean") {
      errors[field] = "Choose yes or no for this requirement.";
    }
  }

  return errors;
}

function isNonNegativeNumber(value) {
  return isNumericInput(value) && Number.isFinite(Number(value)) && Number(value) >= 0;
}

function isNumericInput(value) {
  if (typeof value === "number") return true;
  return typeof value === "string" && value.trim() !== "";
}
