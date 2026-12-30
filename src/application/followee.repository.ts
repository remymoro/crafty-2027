export type Followee = {
  user: string; // celui qui suit
  followee: string; // celui qui est suivi
};

export interface FolloweeRepository {
  saveFollowee(followee: Followee): Promise<void>;
  deleteFollowee(followee: Followee): Promise<void>;
  getFolloweesOf(user: string): Promise<string[]>;
}
