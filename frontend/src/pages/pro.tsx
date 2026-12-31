import { useParams } from "react-router";
import { ProPage } from "@/components/pros/pro-page";
import { proOf } from "@/lib/records";
import NotFound from "@/pages/not-found";

export default function Pro() {
  const { id = "" } = useParams();
  return proOf(id) ? <ProPage key={id} id={id} /> : <NotFound />;
}
