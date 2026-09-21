# Spec

## FCM Notification System
Build the complete FCM notification system for all 13 scenarios.

Step 1 — Create FCM sending utility
Create `src/lib/fcm/send.ts`
Implement `sendFcmToUser` and `sendFcmToOwner`.

Step 2 — Create notification messages file
Create `src/lib/fcm/messages.ts`
Export `FCM_MESSAGES` for all 13 triggers (Auth, Billing, Tasks, Content).

Step 3 — Wire FCM to all 13 triggers
1. NEW_USER_REGISTERED (auth.ts)
2. SUBSCRIPTION_ACTIVATED (admin.ts)
3, 4, 5. SUBSCRIPTION_EXPIRING_5, SUBSCRIPTION_EXPIRING_3, SUBSCRIPTION_EXPIRED (cron)
6. SUBSCRIPTION_RENEWED (admin.ts)
7. TASK_ASSIGNED (tasks.ts)
8. TASK_UPDATED (tasks.ts)
9. TASK_COMPLETED (tasks.ts)
10. CONTENT_SENT_FOR_REVIEW (content-workflow.ts)
11. CONTENT_APPROVED (content-workflow.ts)
12. CONTENT_CHANGES_REQUESTED (content-workflow.ts)
13. CONTENT_ASSIGNED (content.ts)
All FCM calls must be fire-and-forget.

Step 4 — Add Firebase Admin env variables to .env
Step 5 — Install firebase-admin if not installed

## In-App Notification Center
Build a full In-App Notification Center with a bell icon in the navbar.

Step 1 — Database: Add Notification model
Add Notification model to prisma schema with fields: id, userId, type, title, body, link, isRead, createdAt.
Add relation to User model. Run migration.

Step 2 — Create notification service
Create `src/lib/notifications/create.ts`
Implement `createNotification({ userId, type, title, body, link })`

Step 3 — Wire createNotification to all 13 FCM triggers
For every place that calls sendFcmToUser or sendFcmToOwner, also call createNotification with the same title/body and a relevant link.
All createNotification calls must be fire-and-forget.

Step 4 — Create notification actions
Create `src/lib/actions/notifications.ts`
Implement getNotifications (latest 20), getUnreadCount, markAsRead, markAllAsRead.

Step 5 — Build NotificationBell component
Create `src/components/NotificationBell.tsx`
Dropdown with unread count, mark all as read, and timeAgo.

Step 6 — Integrate Bell in workspace navbar
Add NotificationBell to workspace navbar, fetching initial count via getUnreadCount.

Step 7 — Add auto-refresh polling
In NotificationBell, poll every 30 seconds to refresh unread count.
