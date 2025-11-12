import { useParams, Link } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import AuthLayout from "../auth-layout";
import { ResetPasswordForm } from "./components/reset-pasword-form";

export default function ResetPassword() {
  const { identifier } = useParams({ strict: false });

  return (
    <AuthLayout>
      <div className="w-full max-w-[400px] 2xl:max-w-[500px] mx-auto my-auto">
        <Card className="gap-8 shadow-none border-0 my-auto bg-transparent">
          <CardHeader className="px-0">
            <CardTitle className="text-[24px] lg:text-[32px] font-bold tracking-tight text-[#444CE7] leading-[38px] max-w-[400px]">
              Reset Password
            </CardTitle>
            <CardDescription className="mt-1 text-[14px] lg:text-[16px] text-[#000000]">
              Enter your new password and confirm it to reset your password.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-0">
            <ResetPasswordForm />
          </CardContent>

          <CardFooter className="px-0">
            <p className="text-muted-foreground text-center text-sm">
              Remember your password?{" "}
              <Link
                to={`/${identifier}/sign-in` as any}
                className="hover:text-primary underline underline-offset-4"
              >
                Sign in
              </Link>
              .
            </p>
          </CardFooter>
        </Card>
      </div>
    </AuthLayout>
  );
}
