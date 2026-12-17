export const metrics = {
  totalInstantiations: 0,
  reset() {
    this.totalInstantiations = 0;
  }
};

export class AccessDeniedError extends Error {}

export class HeavyReportGenerator {
  constructor(report) {
    this.report = report;
    metrics.totalInstantiations += 1;
  }

  generate() {
    return `Report content for ${this.report.title}`;
  }
}

export class VirtualReportProxy {
  constructor(report) {
    this.report = Object.freeze({ ...report });
    this.realSubject = null;
  }

  getMetadata() {
    return { ...this.report };
  }

  generate() {
    if (this.realSubject === null) {
      this.realSubject = new HeavyReportGenerator(this.report);
    }

    return this.realSubject.generate();
  }
}

export class ProtectionReportProxy {
  constructor(virtualProxy) {
    this.virtualProxy = virtualProxy;
  }

  getMetadata() {
    return this.virtualProxy.getMetadata();
  }

  generate(role) {
    if (role !== this.virtualProxy.getMetadata().required_role) {
      throw new AccessDeniedError('Access Denied');
    }

    return this.virtualProxy.generate();
  }
}

export function createReportCatalog() {
  const definitions = [
    { id: 'report-1', title: 'Financial Q1', required_role: 'admin' },
    { id: 'report-2', title: 'User Analytics', required_role: 'manager' },
    { id: 'report-3', title: 'System Status', required_role: 'guest' }
  ];

  return new Map(definitions.map((report) => [
    report.id,
    new ProtectionReportProxy(new VirtualReportProxy(report))
  ]));
}