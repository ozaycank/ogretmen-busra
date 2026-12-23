import ClientChart from "./ClientChart";
import { AnalyticsService } from "../services/analytics.service";

export default async function AnalyticsChartWrapper() {
  const [weeklyTraffic, gradeDownloads] = await Promise.all([
    AnalyticsService.getWeeklyTraffic(),
    AnalyticsService.getGradeDownloadStats(),
  ]);

  return (
    <ClientChart
      weeklyTraffic={weeklyTraffic}
      gradeDownloads={gradeDownloads}
    />
  );
}
