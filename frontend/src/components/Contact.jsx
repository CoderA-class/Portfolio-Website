import { useEffect, useRef, useState } from 'react';
import { getCvUrl, sendContact } from '../lib/api';
import SectionHeading from './SectionHeading';
import Icon from './Icon';

function ContactForm({ onToast, idPrefix }) {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form).entries());
    setSubmitting(true);
    setSubmitError('');
    try {
      await sendContact(values);
      setSent(true);
      form.reset();
      onToast?.('Message sent. Thanks for reaching out.', 'success');
    } catch (error) {
      const message = error.message || 'Could not send your message. Please try again later.';
      setSubmitError(message);
      onToast?.(message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return sent ? (
    <div className="success-message" role="status">
      <span className="success-icon"><Icon name="badgeCheck" size={20} /></span>
      <h3>Message received.</h3>
      <p>Thanks for getting in touch.</p>
      <button className="text-button" type="button" onClick={() => setSent(false)}>Send another message</button>
    </div>
  ) : (
    <form onSubmit={submit}>
      <label htmlFor={`${idPrefix}-name`}>Name</label>
      <input id={`${idPrefix}-name`} name="name" autoComplete="name" minLength="2" maxLength="100" required />
      <label htmlFor={`${idPrefix}-email`}>Email</label>
      <input id={`${idPrefix}-email`} name="email" type="email" autoComplete="email" maxLength="254" required />
      <label htmlFor={`${idPrefix}-message`}>Message</label>
      <textarea id={`${idPrefix}-message`} name="message" rows="5" minLength="10" maxLength="5000" required />
      <div className="honeypot" aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>Leave this field empty</label>
        <input id={`${idPrefix}-website`} name="website" tabIndex="-1" autoComplete="off" />
      </div>
      {submitError && <p className="form-error" role="alert">{submitError}</p>}
      <button className="button button-gold submit-button" type="submit" disabled={submitting}>
        {submitting ? 'Sending…' : 'Send message'} <Icon name="send" size={16} />
      </button>
      <p className="form-privacy">Your contact details are used only to respond to your message.</p>
    </form>
  );
}

async function downloadCv(onToast) {
  try {
    const url = await getCvUrl();
    window.location.assign(url);
  } catch {
    onToast?.('The CV download is not configured yet.', 'error');
  }
}

function CvDownloadButton({ onToast, className = '' }) {
  return (
    <button className={className} type="button" onClick={() => downloadCv(onToast)}>
      <span><Icon name="download" size={16} />Download CV (PDF)</span>
    </button>
  );
}

export default function Contact({ profile = {}, onToast, title = 'Get in touch', number }) {
  return (
    <section className="section section-contact" id="contact">
      <div className="page-shell">
        <SectionHeading title={title} number={number} />
        <div className="contact-grid">
          <div className="contact-intro">
            <p>{profile.contact_intro || 'For opportunities, questions, or a conversation about a project, send me a message.'}</p>
            <div className="contact-links">
              <a href={profile.github_url} target="_blank" rel="noopener noreferrer"><span><Icon name="github" size={16} />GitHub</span><Icon name="external" size={15} /></a>
              <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer"><span><Icon name="linkedin" size={16} />LinkedIn</span><Icon name="external" size={15} /></a>
              {profile.email && <a href={`mailto:${profile.email}?subject=Hello%20Adriaan`}><span><Icon name="mail" size={16} />Email</span><Icon name="arrowRight" size={16} /></a>}
              <CvDownloadButton className="contact-link-button" onToast={onToast} />
            </div>
          </div>
          <div className="contact-form-wrap">
            <h3 className="contact-form-title"><Icon name="mail" size={20} />{profile.contact_form_title || 'Send a message'}</h3>
            <ContactForm onToast={onToast} idPrefix="contact" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactModal({ profile = {}, onClose, onToast }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    dialog.querySelector('input:not([type="hidden"])')?.focus();
    return () => dialog.close();
  }, []);

  function closeOnEscape(event) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="contact-dialog"
      aria-labelledby="contact-dialog-title"
      onCancel={closeOnEscape}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="contact-dialog-content">
        <div className="contact-dialog-heading">
          <div>
            <h2 id="contact-dialog-title">{profile.contact_modal_title || 'Let’s talk.'}</h2>
          </div>
          <button className="dialog-close" type="button" aria-label="Close contact form" onClick={onClose}><Icon name="x" size={20} /></button>
        </div>
        <p className="contact-dialog-intro">{profile.contact_modal_intro || 'Send a note about an opportunity, a question, or a project.'}</p>
        <div className="contact-form-wrap">
          <ContactForm onToast={onToast} idPrefix="contact-modal" />
        </div>
        <div className="contact-dialog-actions">
          <CvDownloadButton className="button button-secondary contact-link-button" onToast={onToast} />
        </div>
      </div>
    </dialog>
  );
}