import AmbassadorsClient from "./ambassadors-client";

export const metadata = {
  title: "Ambasadorët",
  description:
    "Ambasadorët e E-Studenti: një student në çdo fakultet që sjell materialet, i kontrollon dhe na tregon çfarë ndryshon. Si të bëhesh njëri prej tyre.",
  alternates: { canonical: "https://e-studenti.com/ambasadoret" },
};

export default function Page() {
  return <AmbassadorsClient />;
}
