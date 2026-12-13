export type List = {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  open_count?: number;
};

export type Item = {
  id: string;
  list_id: string;
  text: string;
  is_done: boolean;
  created_at: string;
  position: number;
};
