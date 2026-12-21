import { redirect } from "next/navigation";

export default function LegacyRestaurantVerificationsRedirect() {
  redirect("/admin/restaurants");
}
