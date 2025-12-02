import React, { useState, useEffect, useRef } from 'react';
import { Priority } from '../types';
import { Search, Filter, User, ArrowUpDown, Sparkles, XCircle, Hash, ChevronDown, Check, Tag, Users } from './Icons';
import { SortOption } from '../utils/taskHelpers';
import { ORGANIZATION } from '../constants';
import { useAuth } from '../contexts/AuthContext';

interface KanbanToolbarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onlyMyTasks: boolean;
  setOnlyMyTasks: (onlyMy: boolean) => void;
  filterPriority: Priority | 'ALL';
  setFilterPriority: (priority: Priority | 'ALL') => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  availableTags: string[];
  selectedTags: string[];
  setSelectedTags: (tags: string[]) => void;
  // New Organization Filters
  filterDivision: string;
  setFilterDivision: (div: string) => void;
  filterTeam: string;
  setFilterTeam: (team: string) => void;
}

export const KanbanToolbar: React.FC<KanbanToolbarProps> = ({
  searchQuery,
  setSearchQuery,
  onlyMyTasks,
  setOnlyMyTasks,
  filterPriority,
  setFilterPriority,
  sortBy,
  setSortBy,
  availableTags,
  selectedTags,
  setSelectedTags,
  filterDivision,
  setFilterDivision,
  filterTeam,
  setFilterTeam
}) => {
  const { userProfile } = useAuth(); // Access current user profile for permissions
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
  const tagDropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = userProfile?.isAdmin === true;
  const userDivision = userProfile?.division || '';
  const userTeam = userProfile?.team || '';

  // Effect to enforce constraints for non-admins
  useEffect(() => {
    if (!isAdmin && userDivision) {
        if (filterDivision !== userDivision) {
            setFilterDivision(userDivision);
        }
        if (userTeam && filterTeam !== userTeam) {
             setFilterTeam(userTeam);
        }
    }
  }, [isAdmin, userDivision, userTeam, filterDivision, filterTeam, setFilterDivision, setFilterTeam]);


  const toggleSort = () => {
    const modes: SortOption[] = ['NONE', 'SMART', 'DUE_DATE', 'PRIORITY'];
    const nextIdx = (modes.indexOf(sortBy) + 1) % modes.length;
    setSortBy(modes[nextIdx]);
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(event.target as Node)) {
        setIsTagDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleDivisionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      setFilterDivision(e.target.value);
      setFilterTeam(''); // Reset team when division changes
  };

  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6 px-2 flex-shrink-0 relative z-50">
      {/* Left: Search - Expanded to push right content to the edge */}
      <div className="relative group w-full xl:w-72 xl:mr-auto">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
        <input
          type="text"
          placeholder="업무, 태그, 설명 검색..."
          className="w-full bg-white pl-10 pr-8 py-2.5 rounded-full border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Right: Filters & Sort - Aligned to the right */}
      {/* Changed: overflow-visible to allow dropdowns to show */}
      <div className="flex items-center gap-2 overflow-visible pb-2 xl:pb-0 justify-end flex-wrap xl:flex-nowrap">
        {/* Filter Label */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 text-gray-400 border-r border-gray-200 mr-2 hidden md:flex">
          <Filter className="w-3.5 h-3.5" />
          <span className="text-xs font-medium">필터</span>
        </div>

        {/* Division Filter */}
        <div className={`relative flex items-center bg-white rounded-full px-3 py-2 border border-gray-200 shadow-sm transition-colors ${!isAdmin ? 'bg-gray-50' : 'hover:border-gray-300'}`}>
             <Users className="w-4 h-4 text-gray-400 mr-2" />
             <select 
                value={filterDivision} 
                onChange={handleDivisionChange}
                disabled={!isAdmin} // Disabled for non-admins
                className={`bg-transparent text-sm text-gray-600 focus:outline-none appearance-none pr-4 font-medium ${!isAdmin ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                style={{ backgroundImage: 'none' }}
             >
                 {/* Only show 'All' for Admin */}
                 {isAdmin && <option value="">전체 본부</option>}
                 
                 {Object.keys(ORGANIZATION).map(div => (
                     // If not admin, only render user's division option to be safe/clean
                     (isAdmin || div === userDivision) && (
                        <option key={div} value={div}>{div}</option>
                     )
                 ))}
             </select>
             {isAdmin && <ChevronDown className="w-3 h-3 text-gray-400 absolute right-3 pointer-events-none" />}
        </div>

        {/* Team Filter */}
        {(filterDivision) && (
             <div className={`relative flex items-center bg-white rounded-full px-3 py-2 border border-gray-200 shadow-sm transition-colors animate-in fade-in slide-in-from-left-2 duration-200 ${!isAdmin ? 'bg-gray-50' : 'hover:border-gray-300'}`}>
                <Users className="w-4 h-4 text-gray-400 mr-2" />
                <select 
                    value={filterTeam} 
                    onChange={(e) => setFilterTeam(e.target.value)}
                    disabled={!isAdmin} // Disabled for non-admins
                    className={`bg-transparent text-sm text-gray-600 focus:outline-none appearance-none pr-4 font-medium ${!isAdmin ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                    style={{ backgroundImage: 'none' }}
                >
                    {/* Only show 'All' for Admin */}
                    {isAdmin && <option value="">전체 팀</option>}

                    {ORGANIZATION[filterDivision]?.map(team => (
                        // If not admin, only render user's team
                        (isAdmin || team === userTeam) && (
                            <option key={team} value={team}>{team}</option>
                        )
                    ))}
                </select>
                 {isAdmin && <ChevronDown className="w-3 h-3 text-gray-400 absolute right-3 pointer-events-none" />}
            </div>
        )}

        <div className="w-px h-6 bg-gray-200 mx-1 hidden md:block"></div>

        {/* My Tasks Toggle */}
        <button
          onClick={() => setOnlyMyTasks(!onlyMyTasks)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all whitespace-nowrap
                        ${
                          onlyMyTasks
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-200'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
        >
          <User className="w-4 h-4" />
          내 업무
        </button>

        {/* Tag Filter Dropdown */}
        <div className="relative" ref={tagDropdownRef}>
            <button 
                onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all whitespace-nowrap
                    ${selectedTags.length > 0
                        ? 'bg-indigo-50 text-indigo-600 border-indigo-200 shadow-sm'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
            >
                <Tag className={`w-4 h-4 ${selectedTags.length > 0 ? 'text-indigo-500' : 'text-gray-400'}`} />
                <span>태그 {selectedTags.length > 0 && `(${selectedTags.length})`}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isTagDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isTagDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 p-3 z-[100] animate-in fade-in zoom-in-95 duration-200 origin-top-left">
                    <div className="mb-2 px-1">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Available Tags</span>
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar flex flex-wrap gap-2 p-1">
                        {availableTags.length === 0 ? (
                             <div className="w-full py-8 text-center text-sm text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                 <Tag className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                 <p>생성된 태그가 없습니다.</p>
                             </div>
                        ) : (
                            availableTags.map(tag => {
                                const isSelected = selectedTags.includes(tag);
                                return (
                                    <button
                                        key={tag}
                                        onClick={() => toggleTag(tag)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border
                                            ${isSelected 
                                                ? 'bg-indigo-500 text-white border-indigo-500 shadow-md shadow-indigo-200 transform scale-105' 
                                                : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-white hover:border-indigo-300 hover:text-indigo-600'
                                            }`}
                                    >
                                        {tag}
                                    </button>
                                );
                            })
                        )}
                    </div>
                    {selectedTags.length > 0 && (
                        <div className="pt-3 mt-3 border-t border-gray-100">
                            <button 
                                onClick={() => {
                                    setSelectedTags([]);
                                    setIsTagDropdownOpen(false);
                                }}
                                className="w-full py-2 text-xs font-bold text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-1"
                            >
                                <XCircle className="w-3.5 h-3.5" />
                                필터 초기화
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* Priority Chips */}
        <div className="flex bg-white rounded-full p-1 border border-gray-200 shadow-sm hidden md:flex">
          {(['ALL', Priority.HIGH, Priority.MEDIUM, Priority.LOW] as const).map((p) => (
            <button
              key={p}
              onClick={() => setFilterPriority(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap
                                ${
                                  filterPriority === p
                                    ? 'bg-gray-900 text-white shadow-sm'
                                    : 'text-gray-500 hover:bg-gray-100'
                                }`}
            >
              {p === 'ALL'
                ? '전체'
                : p === Priority.HIGH
                ? '높음'
                : p === Priority.MEDIUM
                ? '중간'
                : '낮음'}
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-gray-200 mx-2 hidden md:block"></div>

        {/* Sort Dropdown */}
        <button
          onClick={toggleSort}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all whitespace-nowrap min-w-[140px] justify-center
                        ${
                          sortBy !== 'NONE'
                            ? 'bg-indigo-50 text-indigo-600 border-indigo-100'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
        >
          {sortBy === 'SMART' ? (
            <Sparkles className="w-4 h-4 text-indigo-500" />
          ) : (
            <ArrowUpDown className="w-4 h-4" />
          )}
          <span>
            {sortBy === 'NONE' && '정렬 없음'}
            {sortBy === 'SMART' && '스마트 정렬'}
            {sortBy === 'DUE_DATE' && '마감일순'}
            {sortBy === 'PRIORITY' && '우선순위순'}
          </span>
        </button>
      </div>
    </div>
  );
};
