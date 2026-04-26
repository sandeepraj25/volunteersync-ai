import React from 'react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../ui/Card.jsx';

export default function ChartCard({ title, subtitle, right, children, bodyClassName = '' }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            {subtitle ? <CardSubtitle>{subtitle}</CardSubtitle> : null}
          </div>
          {right ? <div>{right}</div> : null}
        </div>
      </CardHeader>
      <CardBody className={bodyClassName}>{children}</CardBody>
    </Card>
  );
}
