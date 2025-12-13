import { TeamService } from "./supabase-service";
import type { Team } from "@/types/database";

/**
 * Get current team from localStorage (either full data or by access code)
 * This helper ensures we can always get team data even if only PIN is stored
 */
export async function getCurrentTeam(): Promise<Team | null> {
  try {
    // Try to get full team data first (from direct team selection)
    const teamDataStr = localStorage.getItem("selected_team_data");

    if (teamDataStr) {
      try {
        const teamData = JSON.parse(teamDataStr);
        if (teamData && teamData.id && teamData.id !== "") {
          return teamData;
        }
      } catch (parseError) {
        console.error("Failed to parse team data:", parseError);
        localStorage.removeItem("selected_team_data");
      }
    }

    // If no full data, try to get by access code (from PIN login)
    const accessCode = localStorage.getItem("last_access_code");

    if (accessCode) {
      const team = await TeamService.getByAccessCode(accessCode);

      if (team && team.id && team.id !== "") {
        // Cache the full team data for subsequent calls
        localStorage.setItem("selected_team_data", JSON.stringify(team));
        return team;
      }
    }

    return null;
  } catch (error) {
    console.error("Failed to get current team:", error);
    return null;
  }
}

/**
 * Save team data to localStorage
 */
export function saveTeamData(team: Team): void {
  localStorage.setItem("selected_team_data", JSON.stringify(team));
  localStorage.setItem("selected_team_id", team.id);
  localStorage.setItem("selected_team_name", team.name);
}

/**
 * Clear team data from localStorage
 */
export function clearTeamData(): void {
  localStorage.removeItem("selected_team_data");
  localStorage.removeItem("selected_team_id");
  localStorage.removeItem("selected_team_name");
  // Keep last_access_code for quick re-login
}
