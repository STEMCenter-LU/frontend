// which onboarding form is showing. JS has no enum keyword (that's TypeScript), so a frozen object does the job
export const OnBoardingEnum = Object.freeze({
    SignIn: "sign in",
    SignUp: "sign up",
});
