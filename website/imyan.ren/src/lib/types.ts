export interface IFriendData {
    class_name?: string
    class_desc?: string
    link_list: IFriendItem[]
}

export interface IFriendItem {
    name: string
    link: string
    avatar?: string | null
    desc?: string | null
    isAccessDenied?: boolean
}
