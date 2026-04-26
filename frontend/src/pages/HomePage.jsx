import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, HandHeart, MapPin, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card.jsx';

export default function HomePage() {
  return (
    <div>
      <section className="bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-6xl mx-auto px-4 py-14">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm">
                <Sparkles className="w-4 h-4" />
                Smart Resource Allocation
              </div>
              <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight text-slate-900">
                VolunteerSync AI
              </h1>
              <p className="mt-3 text-lg text-slate-600">
                Smart Volunteer Coordination for Social Impact. Match the right volunteers to the right tasks using a simple, explainable scoring system.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link to="/volunteer/register">
                  <Button size="lg" className="w-full sm:w-auto">
                    Join as Volunteer <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link to="/ngo/signup">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    Create NGO Account
                  </Button>
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-sm text-slate-600">
                <div className="p-3 rounded-xl bg-white border">
                  <div className="font-semibold text-slate-900">Explainable</div>
                  <div>Score-based matching</div>
                </div>
                <div className="p-3 rounded-xl bg-white border">
                  <div className="font-semibold text-slate-900">Fast</div>
                  <div>Hackathon-ready MVP</div>
                </div>
                <div className="p-3 rounded-xl bg-white border">
                  <div className="font-semibold text-slate-900">Practical</div>
                  <div>Filters + analytics</div>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>How it works</CardTitle>
                  <CardSubtitle>Simple steps for NGOs and volunteers</CardSubtitle>
                </CardHeader>
                <CardBody className="grid gap-3">
                  <Step
                    icon={<HandHeart className="w-4 h-4" />}
                    title="1) Volunteers register"
                    text="Add skills, availability, city, and preferred cause."
                  />
                  <Step
                    icon={<MapPin className="w-4 h-4" />}
                    title="2) NGOs create tasks"
                    text="Define required skills, location, urgency, category, and date."
                  />
                  <Step
                    icon={<BrainCircuit className="w-4 h-4" />}
                    title="3) Auto recommendations"
                    text="We compute a match score out of 100 and show top matches."
                  />
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Key features</CardTitle>
                  <CardSubtitle>Built for coordination and transparency</CardSubtitle>
                </CardHeader>
                <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <Feature title="Volunteer registration" text="Clean form + validation." />
                  <Feature title="Task management" text="Create, edit, delete tasks." />
                  <Feature title="Recommendations" text="Task→volunteers and volunteer→tasks." />
                  <Feature title="Analytics" text="Cards + charts for insights." />
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-4">
          <ImpactCard
            title="Education"
            text="Tutoring, mentoring, learning camps, and digital literacy."
          />
          <ImpactCard
            title="Health"
            text="Camp registration, patient support, and awareness drives."
          />
          <ImpactCard
            title="Environment"
            text="Cleanup, plantation, and community sustainability events."
          />
        </div>
      </section>
    </div>
  );
}

function Step({ icon, title, text }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">{icon}</div>
      <div>
        <div className="font-medium text-slate-900">{title}</div>
        <div className="text-sm text-slate-600">{text}</div>
      </div>
    </div>
  );
}

function Feature({ title, text }) {
  return (
    <div className="p-4 rounded-xl border bg-white">
      <div className="font-medium text-slate-900">{title}</div>
      <div className="text-slate-600">{text}</div>
    </div>
  );
}

function ImpactCard({ title, text }) {
  return (
    <div className="p-6 rounded-2xl border bg-white shadow-soft">
      <div className="text-lg font-semibold text-slate-900">{title}</div>
      <div className="mt-1 text-sm text-slate-600">{text}</div>
      <div className="mt-4">
        <Link to="/volunteer/register" className="text-sm font-medium text-slate-900 hover:underline">
          Get involved
        </Link>
      </div>
    </div>
  );
}
