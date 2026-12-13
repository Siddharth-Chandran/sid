import type { Metadata } from 'next';
import { getCopy, getProfile, getPublicContactChannels } from '@/lib/content';
import { ContactExperience } from '@/components/contact/ContactExperience';

export const metadata: Metadata = {
  title: 'Continue? — Contact Karthic Chandran',
  description:
    'Get in touch with Karthic Chandran for game design roles, collaborations, or playtest feedback.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  const copy = getCopy();
  const profile = getProfile();
  const publicChannels = getPublicContactChannels();

  return (
    <ContactExperience
      copy={copy.contact}
      email={profile.contact.email}
      publicChannels={publicChannels}
    />
  );
}
