import { apiRoute } from "@/lib/api/handler";
import {
  getAttendanceChart,
  getClientDeploymentChart,
  getDashboardStats,
  getEmployeeStatusChart,
  getExpiringContracts,
  getOperationalAlerts,
  getRecentActivity,
  getRecentApplications,
  getRecruitmentChart,
  getRevenueChart,
} from "@/server/dashboard";

export const GET = apiRoute(
  { permission: "dashboard.read" },
  async () => {
    const [
      stats,
      recruitment,
      attendance,
      deployment,
      employeeStatus,
      revenue,
      expiringContracts,
      recentApplications,
      recentActivity,
      alerts,
    ] = await Promise.all([
      getDashboardStats(),
      getRecruitmentChart(),
      getAttendanceChart(),
      getClientDeploymentChart(),
      getEmployeeStatusChart(),
      getRevenueChart(),
      getExpiringContracts(),
      getRecentApplications(),
      getRecentActivity(),
      getOperationalAlerts(),
    ]);

    return {
      stats,
      charts: {
        recruitment,
        attendance,
        deployment,
        employeeStatus,
        revenue,
      },
      expiringContracts,
      recentApplications,
      recentActivity,
      alerts,
    };
  },
);
