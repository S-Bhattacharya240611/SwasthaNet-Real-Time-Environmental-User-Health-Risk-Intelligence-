/**
 * SwasthaNet Notification Service
 * Provides push notification support for APK deployment
 * Compatible with Cordova and Capacitor
 * 
 * Features:
 * - Hydration reminders (every 2 hours based on health baseline)
 * - Daily health check reminders (morning alert)
 * - High risk alerts (immediate notification)
 */

class NotificationService {
    constructor() {
        this.isEnabled = false;
        this.platform = this.detectPlatform();
        this.notificationPermission = false;
        this.reminders = {};
    }

    /**
     * Detect platform (web, cordova, capacitor)
     */
    detectPlatform() {
        if (window.cordova) {
            return 'cordova';
        }
        if (window.Capacitor) {
            return 'capacitor';
        }
        if ('serviceWorker' in navigator) {
            return 'web';
        }
        return 'unknown';
    }

    /**
     * Initialize notification service
     */
    async initialize() {
        if (this.platform === 'cordova') {
            this.initCordova();
        } else if (this.platform === 'capacitor') {
            this.initCapacitor();
        } else if (this.platform === 'web') {
            this.initWeb();
        }
    }

    /**
     * Initialize Cordova notifications
     */
    initCordova() {
        if (!window.cordova || !window.cordova.plugins) {
            console.log('Cordova plugins not available');
            return;
        }

        const NotificationPlugin = window.cordova.plugins.notification;
        if (!NotificationPlugin) {
            console.log('Notification plugin not available');
            return;
        }

        // Request permission
        if (NotificationPlugin.requestPermission) {
            NotificationPlugin.requestPermission('badge,sound,alert', () => {
                this.notificationPermission = true;
                this.isEnabled = true;
                console.log('Cordova notifications enabled');
            }, () => {
                console.log('Notification permission denied');
            });
        }
    }

    /**
     * Initialize Capacitor notifications
     */
    async initCapacitor() {
        try {
            const { LocalNotifications } = window.Capacitor.Plugins;
            if (!LocalNotifications) {
                console.log('Capacitor LocalNotifications plugin not available');
                return;
            }

            // Request permission
            const permission = await LocalNotifications.requestPermission();
            if (permission.display === 'granted') {
                this.notificationPermission = true;
                this.isEnabled = true;
                console.log('Capacitor notifications enabled');
            }
        } catch (error) {
            console.log('Capacitor initialization error:', error);
        }
    }

    /**
     * Initialize Web notifications (browser)
     */
    initWeb() {
        if (!('Notification' in window)) {
            console.log('Browser notifications not supported');
            return;
        }

        if (Notification.permission === 'granted') {
            this.notificationPermission = true;
            this.isEnabled = true;
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.notificationPermission = true;
                    this.isEnabled = true;
                    console.log('Web notifications enabled');
                }
            });
        }
    }

    /**
     * Send hydration reminder
     */
    sendHydrationReminder() {
        if (!this.isEnabled) return;

        const message = "Time to drink water! Staying hydrated is key to your health.";
        const title = 'SwasthaNet';

        if (this.platform === 'cordova') {
            this.sendCordovaNotification(title, message);
        } else if (this.platform === 'capacitor') {
            this.sendCapacitorNotification(title, message);
        } else if (this.platform === 'web') {
            this.sendWebNotification(title, message);
        }
    }

    /**
     * Send daily health check reminder
     */
    sendDailyCheckReminder() {
        if (!this.isEnabled) return;

        const message = "How are you feeling today? Don't forget your daily health check!";
        const title = 'SwasthaNet - Daily Check';

        if (this.platform === 'cordova') {
            this.sendCordovaNotification(title, message);
        } else if (this.platform === 'capacitor') {
            this.sendCapacitorNotification(title, message);
        } else if (this.platform === 'web') {
            this.sendWebNotification(title, message);
        }
    }

    /**
     * Send high risk alert
     */
    sendHighRiskAlert() {
        if (!this.isEnabled) return;

        const message = 'Your health assessment shows high risk. Please consult a healthcare provider.';
        const title = 'SwasthaNet - ⚠️ High Risk Alert';

        if (this.platform === 'cordova') {
            this.sendCordovaNotification(title, message);
        } else if (this.platform === 'capacitor') {
            this.sendCapacitorNotification(title, message);
        } else if (this.platform === 'web') {
            this.sendWebNotification(title, message);
        }
    }

    /**
     * Send Cordova notification
     */
    sendCordovaNotification(title, message) {
        try {
            const NotificationPlugin = window.cordova.plugins.notification;
            if (NotificationPlugin && NotificationPlugin.local) {
                NotificationPlugin.local.schedule({
                    id: Date.now(),
                    title: title,
                    text: message,
                    foreground: true,
                    sound: true,
                    badge: 1
                });
            }
        } catch (error) {
            console.error('Cordova notification error:', error);
        }
    }

    /**
     * Send Capacitor notification
     */
    async sendCapacitorNotification(title, message) {
        try {
            const { LocalNotifications } = window.Capacitor.Plugins;
            if (LocalNotifications) {
                await LocalNotifications.schedule({
                    notifications: [
                        {
                            title: title,
                            body: message,
                            id: Date.now(),
                            schedule: { at: new Date(Date.now() + 1000) }
                        }
                    ]
                });
            }
        } catch (error) {
            console.error('Capacitor notification error:', error);
        }
    }

    /**
     * Send Web notification (browser)
     */
    sendWebNotification(title, message) {
        try {
            if (this.notificationPermission && 'Notification' in window) {
                new Notification(title, {
                    body: message,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="%234ade80"/><text x="50" y="60" text-anchor="middle" font-size="60" font-family="Arial" fill="white">♥</text></svg>',
                    tag: 'swasthanet-notification',
                    requireInteraction: false
                });
            }
        } catch (error) {
            console.error('Web notification error:', error);
        }
    }

    /**
     * Schedule hydration reminders
     */
    scheduleHydrationReminders(userProfile) {
        // Clear existing hydration reminders
        if (this.reminders.hydration) {
            clearInterval(this.reminders.hydration);
        }

        // Schedule new hydration reminder (every 2 hours = 120 minutes)
        const intervalMinutes = userProfile.locationType === 'rural' ? 90 : 120;

        this.reminders.hydration = setInterval(() => {
            this.sendHydrationReminder();
        }, intervalMinutes * 60 * 1000);

        console.log(`Hydration reminders scheduled every ${intervalMinutes} minutes`);
    }

    /**
     * Schedule daily health check reminder
     */
    scheduleDailyCheckReminder() {
        // Clear existing daily reminder
        if (this.reminders.dailyCheck) {
            clearInterval(this.reminders.dailyCheck);
        }

        // Schedule for 7 AM
        const now = new Date();
        const scheduledTime = new Date();
        scheduledTime.setHours(7, 0, 0, 0);

        if (now > scheduledTime) {
            scheduledTime.setDate(scheduledTime.getDate() + 1);
        }

        const timeUntilReminder = scheduledTime - now;

        // Set initial timeout
        let dailyTimeout = setTimeout(() => {
            this.sendDailyCheckReminder();

            // Then set recurring interval (24 hours)
            this.reminders.dailyCheck = setInterval(() => {
                this.sendDailyCheckReminder();
            }, 24 * 60 * 60 * 1000);
        }, timeUntilReminder);

        console.log(`Daily health check reminder scheduled for 7 AM`);
    }

    /**
     * Stop all reminders
     */
    stopAllReminders() {
        if (this.reminders.hydration) {
            clearInterval(this.reminders.hydration);
        }
        if (this.reminders.dailyCheck) {
            clearInterval(this.reminders.dailyCheck);
        }
        console.log('All reminders stopped');
    }

    /**
     * Check if notifications are enabled
     */
    areNotificationsEnabled() {
        return this.isEnabled && this.notificationPermission;
    }
}

// Create global notification service instance
const notificationService = new NotificationService();
