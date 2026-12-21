import { redirect } from "next/navigation";

export default function LegacyFoodVerificationsRedirect() {
  redirect("/admin/listings");
}
