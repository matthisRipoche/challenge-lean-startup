import { redirect } from "next/navigation";

// La santé de l'équipe est l'accueil du coach (EF-60) : les anciens liens y mènent.
export default function SantePage() {
  redirect("/accueil");
}
