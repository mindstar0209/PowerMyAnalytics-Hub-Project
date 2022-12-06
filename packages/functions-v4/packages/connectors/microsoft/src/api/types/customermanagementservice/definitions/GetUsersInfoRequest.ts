/** GetUsersInfoRequest */
export interface GetUsersInfoRequest {
  /** xs:long */
  CustomerId?: string;
  /** UserLifeCycleStatus|xs:string|Pending,Active,Inactive,Deleted */
  StatusFilter?: string;
}
