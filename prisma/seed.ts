import { PrismaClient, BotTone, DocumentType, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create demo company
  const company = await prisma.company.upsert({
    where: { widgetToken: 'demo-hotel-widget-token-2024' },
    update: {},
    create: {
      name: 'Demo Hotel',
      industry: 'Hospitality',
      widgetToken: 'demo-hotel-widget-token-2024',
      botName: 'HotelBot',
      botTone: BotTone.FRIENDLY,
      language: 'it',
      active: true,
    },
  })

  console.log('Company created:', company.name)

  // Create admin user
  const hashedPassword = await bcrypt.hash('password123', 12)
  const user = await prisma.user.upsert({
    where: { email: 'admin@demohotel.it' },
    update: {},
    create: {
      name: 'Admin Demo',
      email: 'admin@demohotel.it',
      password: hashedPassword,
      companyId: company.id,
      role: Role.ADMIN,
    },
  })

  console.log('User created:', user.email)

  // Create chatbot
  const chatbot = await prisma.chatbot.upsert({
    where: { id: 'demo-chatbot-001' },
    update: {},
    create: {
      id: 'demo-chatbot-001',
      companyId: company.id,
      systemPrompt:
        'Sei HotelBot, l\'assistente virtuale del Demo Hotel. Sei cordiale, professionale e sempre pronto ad aiutare gli ospiti. Rispondi sempre in italiano a meno che l\'ospite non scriva in un\'altra lingua.',
      active: true,
    },
  })

  console.log('Chatbot created:', chatbot.id)

  // Create FAQ documents
  const faqs = [
    {
      title: 'Orari check-in e check-out',
      content:
        'Il check-in al Demo Hotel è disponibile dalle ore 14:00. Il check-out deve essere effettuato entro le ore 11:00. È possibile richiedere un early check-in o late check-out soggetto a disponibilità e potrebbe essere soggetto a costo aggiuntivo. Per richieste speciali contattare la reception.',
      type: DocumentType.FAQ,
    },
    {
      title: 'Servizi inclusi nella tariffa',
      content:
        'La tariffa standard include: colazione a buffet dal lunedì al venerdì dalle 7:00 alle 10:00 (sabato e domenica fino alle 10:30), WiFi gratuito in tutte le aree dell\'hotel, accesso alla palestra, parcheggio gratuito nel parcheggio esterno. Non sono inclusi: minibar, servizio in camera, spa e trattamenti.',
      type: DocumentType.FAQ,
    },
    {
      title: 'Politica di cancellazione',
      content:
        'La prenotazione può essere cancellata gratuitamente fino a 48 ore prima dell\'arrivo. In caso di cancellazione tardiva o no-show, verrà addebitata una notte. Per prenotazioni di gruppo (5+ camere) la politica di cancellazione è di 7 giorni prima dell\'arrivo. Per modificare una prenotazione contattare reception@demohotel.it o chiamare +39 02 1234567.',
      type: DocumentType.FAQ,
    },
  ]

  for (const faq of faqs) {
    await prisma.knowledgeDocument.create({
      data: {
        companyId: company.id,
        title: faq.title,
        content: faq.content,
        type: faq.type,
      },
    })
  }

  console.log('FAQs created:', faqs.length)
  console.log('Seed completed successfully!')
  console.log('\nDemo credentials:')
  console.log('  Email: admin@demohotel.it')
  console.log('  Password: password123')
  console.log('  Widget Token:', company.widgetToken)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
