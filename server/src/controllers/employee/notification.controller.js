import { dataStore } from '../../database/dataStore.js';
import { sendError } from '../../utils/apiResponse.js';

function notificationScope(account) {
  const user = dataStore.mapToEmployeeUser(account);
  return (notification) => {
    if (notification.audience === 'ADMIN') return false;
    if (notification.targetEmployeeId) return String(notification.targetEmployeeId) === user.id;
    if (notification.audience === 'DEPARTMENT_HEAD') {
      return user.role === 'DEPARTMENT_HEAD' && (!notification.department ||
        notification.department.toLowerCase() === user.department.toLowerCase());
    }
    // Older leave decisions were stored without the employee they belong to.
    if (notification.category === 'LEAVE') return false;
    return ['ALL', 'EMPLOYEE'].includes(notification.audience);
  };
}

export const getNotifications = (req, res) => {
  return res.json(dataStore.getNotifications().filter(notificationScope(req.account)));
};

export const markRead = (req, res) => {
  const notif = dataStore.markNotificationRead(req.params.id, true, notificationScope(req.account));
  if (!notif) return sendError(res, 'Notification not found.', 404);
  return res.json({ success: true, notification: notif });
};
