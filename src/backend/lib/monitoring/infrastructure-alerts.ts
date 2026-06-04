export interface Alert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  message: string;
  timestamp: Date;
  resolved: boolean;
  metadata?: Record<string, any>;
}

export class AlertManager {
  private alerts: Map<string, Alert> = new Map();
  private alertCallbacks: Map<string, (alert: Alert) => void> = new Map();

  createAlert(
    severity: Alert['severity'],
    type: string,
    message: string,
    metadata?: Record<string, any>
  ): Alert {
    const alert: Alert = {
      id: this.generateAlertId(),
      severity,
      type,
      message,
      timestamp: new Date(),
      resolved: false,
      metadata,
    };

    this.alerts.set(alert.id, alert);
    this.triggerAlert(alert);

    return alert;
  }

  resolveAlert(alertId: string) {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.resolved = true;
      console.log(`Alert resolved: ${alert.id}`);
    }
  }

  getActiveAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter(alert => !alert.resolved);
  }

  getAlertsBySeverity(severity: Alert['severity']): Alert[] {
    return Array.from(this.alerts.values()).filter(
      alert => alert.severity === severity && !alert.resolved
    );
  }

  getAlertsByType(type: string): Alert[] {
    return Array.from(this.alerts.values()).filter(
      alert => alert.type === type && !alert.resolved
    );
  }

  registerAlertCallback(type: string, callback: (alert: Alert) => void) {
    this.alertCallbacks.set(type, callback);
  }

  private triggerAlert(alert: Alert) {
    const callback = this.alertCallbacks.get(alert.type);
    if (callback) {
      callback(alert);
    }

    // Log critical alerts
    if (alert.severity === 'critical') {
      console.error(`CRITICAL ALERT [${alert.type}]: ${alert.message}`);
    }
  }

  private generateAlertId(): string {
    return `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  clearOldAlerts(ageThreshold: number = 24 * 3600000) {
    const cutoffDate = Date.now() - ageThreshold;
    
    for (const [id, alert] of this.alerts) {
      if (alert.timestamp.getTime() < cutoffDate && alert.resolved) {
        this.alerts.delete(id);
      }
    }
  }
}

export const alertManager = new AlertManager();

// Pre-register common alert types
alertManager.registerAlertCallback('worker-failure', (alert) => {
  // Send to monitoring service, Slack, etc.
  console.log(`Worker failure alert: ${alert.message}`);
});

alertManager.registerAlertCallback('queue-backlog', (alert) => {
  console.log(`Queue backlog alert: ${alert.message}`);
});

alertManager.registerAlertCallback('high-error-rate', (alert) => {
  console.log(`High error rate alert: ${alert.message}`);
});
