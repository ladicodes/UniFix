import { useParams } from "react-router";
import { JobPage } from "@/components/jobs/job-page";
import { JOB_IDS } from "@/lib/job-ids";
import NotFound from "@/pages/not-found";

export default function Job() {
  const { id = "" } = useParams();
  return JOB_IDS.includes(id) ? <JobPage key={id} id={id} /> : <NotFound />;
}
