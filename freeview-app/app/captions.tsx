import React from 'react';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { LiveCaptions } from '../src/components/LiveCaptions';
export default function CaptionsPage(){
  return <AppShell><PageHeader eyebrow="Listen in your language" title="Live captions & translation" description="Follow spoken broadcasts in a language you understand."/><LiveCaptions/></AppShell>;
}
