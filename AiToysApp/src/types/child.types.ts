/**
 * 儿童档案类型定义
 */

/** 儿童性别 */
export type ChildGender = 'male' | 'female' | 'unknown';

/** 儿童年龄段 */
export type ChildAgeGroup = 'toddler' | 'child' | 'teenager';
export type ChildAgeGroupZh = '幼儿' | '儿童' | '少年';

/** 儿童档案信息 */
export interface ChildProfile {
  id: string;
  name: string;
  nickname: string;
  gender: ChildGender;
  birthDate: string;
  age: number;
  ageGroup: ChildAgeGroup;
  avatar?: string;
  parentId: string;
  createdAt: string;
  updatedAt: string;
}

/** 儿童档案编辑表单 */
export interface ChildProfileForm {
  name: string;
  nickname: string;
  gender: ChildGender;
  birthDate: string;
  avatar?: string;
}

/** 创建儿童档案请求 */
export interface CreateChildRequest {
  name: string;
  nickname: string;
  gender: ChildGender;
  birthDate: string;
  avatar?: string;
}

/** 更新儿童档案请求 */
export interface UpdateChildRequest {
  id: string;
  name?: string;
  nickname?: string;
  gender?: ChildGender;
  birthDate?: string;
  avatar?: string;
}

/** 儿童档案列表项 */
export interface ChildListItem {
  id: string;
  name: string;
  nickname: string;
  gender: ChildGender;
  age: number;
  avatar?: string;
  boundDevices: number;
}

/** 根据年龄段获取年龄组标签 */
export function getAgeGroupLabel(age: number): ChildAgeGroupZh {
  if (age <= 7) return '幼儿';
  if (age <= 16) return '儿童';
  return '少年';
}

/** 根据年龄计算年龄组 */
export function getAgeGroup(age: number): ChildAgeGroup {
  if (age <= 7) return 'toddler';
  if (age <= 16) return 'child';
  return 'teenager';
}

/** 根据出生日期计算年龄 */
export function calculateAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}
