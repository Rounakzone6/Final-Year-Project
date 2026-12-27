import axios from "axios";

const verifyRecaptcha = async (token) => {
  if (!process.env.RECAPTCHA_SECRET_KEY) {
    return {
      success: false,
      status: 500,
      message: "reCAPTCHA is not configured on the server.",
    };
  }
  if (!token || typeof token !== "string") {
    return {
      success: false,
      status: 400,
      message: "reCAPTCHA token is required.",
    };
  }

  const params = new URLSearchParams();
  params.append("secret", process.env.RECAPTCHA_SECRET_KEY);
  params.append("response", token);

  const response = await axios.post(
    "https://www.google.com/recaptcha/api/siteverify",
    params,
    { timeout: 10000 }
  );

  if (!response.data?.success) {
    return {
      success: false,
      status: 400,
      message: "reCAPTCHA verification failed. Please try again.",
    };
  }

  return { success: true };
};

export default verifyRecaptcha;
