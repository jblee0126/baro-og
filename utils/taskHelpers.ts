
import { Task, Priority, TaskStatus } from "../types";

export type SortOption = 'NONE' | 'DUE_DATE' | 'PRIORITY' | 'SMART';

interface FilterOptions {
  query: string;
  priority: Priority | 'ALL';
  onlyMyTasks: boolean;
  currentUserId?: string; 
  selectedTags?: string[]; 
  // Added fields for organization filter
  filterDivision?: string;
  filterTeam?: string;
  usersMap?: Record<string, { division?: string; team?: string; name: string }>;
}

export const getSortedAndFilteredTasks = (
  tasks: Task[],
  filters: FilterOptions,
  sortBy: SortOption
): Task[] => {
  let result = [...tasks];

  // 1. Filter
  if (filters.query) {
    const lowerQ = filters.query.toLowerCase();
    result = result.filter(t => 
      t.title.toLowerCase().includes(lowerQ) || 
      t.description.toLowerCase().includes(lowerQ) ||
      t.product.toLowerCase().includes(lowerQ) ||
      (t.tags && t.tags.some(tag => tag.toLowerCase().includes(lowerQ))) // Also search in tags
    );
  }

  if (filters.priority !== 'ALL') {
    result = result.filter(t => t.priority === filters.priority);
  }

  if (filters.onlyMyTasks && filters.currentUserId) {
    result = result.filter(t => t.createdBy === filters.currentUserId || t.assigneeId === filters.currentUserId);
  }

  if (filters.selectedTags && filters.selectedTags.length > 0) {
    result = result.filter(t => 
      t.tags && filters.selectedTags!.every(selectedTag => t.tags!.includes(selectedTag))
    );
  }

  // Organization Filter (Division & Team)
  if (filters.usersMap && (filters.filterDivision || filters.filterTeam)) {
      result = result.filter(t => {
          const creator = filters.usersMap![t.createdBy];
          
          if (!creator) {
              return false; 
          }

          const matchDivision = !filters.filterDivision || creator.division === filters.filterDivision;
          const matchTeam = !filters.filterTeam || creator.team === filters.filterTeam;

          return matchDivision && matchTeam;
      });
  }

  // 2. Sort
  if (sortBy !== 'NONE') {
    result.sort((a, b) => {
      if (sortBy === 'DUE_DATE') {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'PRIORITY') {
        const pScore = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
        return pScore[b.priority] - pScore[a.priority];
      }
      if (sortBy === 'SMART') {
        // Smart Sort: Weight = Priority Score + Due Date Urgency
        const pScore = { [Priority.HIGH]: 100, [Priority.MEDIUM]: 50, [Priority.LOW]: 10 };
        const now = new Date().getTime();
        const aDue = new Date(a.dueDate).getTime();
        const bDue = new Date(b.dueDate).getTime();
        
        // Closer due date = higher score
        const aDays = (aDue - now) / (1000 * 60 * 60 * 24);
        const bDays = (bDue - now) / (1000 * 60 * 60 * 24);
        
        const aScore = pScore[a.priority] - aDays;
        const bScore = pScore[b.priority] - bDays;
        
        return bScore - aScore;
      }
      return 0;
    });
  }

  return result;
};
