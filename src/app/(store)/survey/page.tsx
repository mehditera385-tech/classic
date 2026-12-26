import { SectionTitle } from "@/components/presentation";
import { SurveyForm } from "@/components/survey";
import { getStore } from "@/lib/server/content";

export const metadata = {title: "نظرسنجی"};
export default async function SurveyPage() {
  const {settings} = await getStore();
  return <div className="inner-page info-page">
    <div className="wrap content-wrap">
      <SectionTitle title="نظرسنجی" main/>
      <SurveyForm question={settings.surveyQuestion}/>
    </div>
  </div>;
}
