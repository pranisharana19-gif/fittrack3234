import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@mui/material';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

export function FirstUseGuide() {
  const [open, setOpen] = useState(true);
  return <section className="first-use-guide panel" aria-labelledby="first-use-title">
    <div className="first-use-heading"><div><span className="eyebrow">NEW TO FITTRACK?</span><h2 id="first-use-title">Your first workout in 3 steps</h2></div><Button aria-expanded={open} aria-controls="first-use-steps" onClick={() => setOpen(value => !value)} startIcon={<BookOpen size={16} />} endIcon={open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}>{open ? 'Hide guide' : 'Show guide'}</Button></div>
    {open && <div id="first-use-steps"><ol className="first-use-steps">
      <li><span className="first-use-number" aria-hidden="true">1</span><div><h3>Find exercises</h3><p>Use the search box below or choose a muscle group. Open an exercise for instructions, then choose <strong>Add to workout</strong>.</p></div></li>
      <li><span className="first-use-number" aria-hidden="true">2</span><div><h3>Create a routine</h3><p>Open <strong>My workout</strong>, enter a routine name, and set your sets and reps. Choose <strong>Save routine</strong>.</p></div></li>
      <li><span className="first-use-number" aria-hidden="true">3</span><div><h3>Start your workout</h3><p>Under <strong>Saved routines</strong>, choose <strong>Start workout</strong>. Follow your exercises, complete each set, and use the rest timer.</p></div></li>
    </ol><div className="first-use-footer"><span>Start with one exercise. You can add more later.</span><Button component={Link} to="/my-workout" variant="outlined">Go to My workout</Button></div></div>}
  </section>;
}