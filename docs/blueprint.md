# **App Name**: Grand Concierge AI

## Core Features:

- AI-Powered Concierge Chat: Provides a guest interface for interacting with 'Cleo', an AI concierge tool that leverages uploaded hotel information to answer guest questions in an elegant, professional tone. If the tool cannot find information, it will suggest contacting staff.
- Admin Content Management: An administrative interface for securely uploading hotel information in PDF format, which serves as the exclusive knowledge base for the AI concierge. The extracted text is stored in-memory for immediate use.
- Admin Analytics Dashboard: A protected administrative dashboard displaying real-time statistics including total chat sessions, categorized topic queries (e.g., 'Rooms', 'Restaurant'), and a log of all guest inquiries escalated to hotel staff, using in-memory storage.
- Guest Inquiry Escalation System: An integrated form that appears when 'Cleo' cannot answer a question, allowing guests to submit their details and specific inquiries. These submissions are stored in-memory and trigger an email notification to designated hotel staff.
- Thematic & Animated User Experience: A meticulously crafted 'Grand Opulence' visual design theme consistently applied across all interfaces, featuring a bespoke color palette, custom typography hierarchy, subtle background noise texture, ornamental dividers, and extensive use of Framer Motion for smooth transitions and interactive elements, ensuring a luxurious digital feel.

## Style Guidelines:

- Primary color (Rich Gold): #C9A84C. This elegant gold hue is used for key accents, interactive elements, and prominent text to evoke luxury.
- Background color (Deep Charcoal): #0F0F0F. A profound, near-black charcoal forms the primary background, offering a sophisticated canvas. A warm black (#1A1714) provides subtle variation.
- Accent color (Champagne): #F5E6C8. This bright, analogous champagne color is used for secondary text, borders, and UI highlights, providing a warm contrast to the dark background.
- Surface/Text color (Ivory): #FAF7F2. Utilized for light-colored surfaces and accessible text where higher contrast is needed, contributing to the refined aesthetic.
- Headings & Hotel Name: 'Playfair Display' (serif). Used for its distinctive, elegant character in all primary headings and the hotel name.
- Subheadings & Decorative Text: 'Cormorant Garamond' (serif). Provides a complementary classic feel for subheadings and other decorative textual elements.
- Body & UI Text: 'DM Sans' (sans-serif). A modern, readable sans-serif font for all general body text, user interface elements, and input fields. Note: currently only Google Fonts are supported.
- Elegantly designed gold or champagne-toned SVG icons reflecting a luxury hotel theme (e.g., chat bubble, concierge bell, settings gear, document, upload), integrated with ornamental accents like corner brackets.
- Spacious, asymmetrical layouts with a strong emphasis on content hierarchy. Desktop layouts feature distinct panels and sidebars for navigation, while mobile interfaces are designed to be full-screen and stack responsively, using a bottom tab bar for admin navigation.
- Comprehensive use of Framer Motion for subtle and elegant animations across the entire application, including fluid page transitions, message reveal animations, button hover effects (e.g., gold glow, subtle scaling), and animated data visualizations like count-up statistics and bar chart entries. Typing indicators employ staggered CSS keyframe animations for a polished touch.