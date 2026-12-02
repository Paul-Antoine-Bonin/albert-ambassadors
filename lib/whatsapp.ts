import type { Ambassador, AmbassadorMatch } from "./db"

// Click-to-chat link with a prefilled first message in the prospect's language.
export function waLink(m: AmbassadorMatch, amb: Ambassador) {
  if (!m.phone) return null
  const parent = m.role === "parent"
  let text: string
  if (m.language === "French") {
    text = parent
      ? `Bonjour ${m.first_name}, je suis ${amb.first_name}, ${amb.gender === "F" ? "étudiante" : "étudiant"} en ${amb.level} à Albert School. L'équipe admissions m'a transmis votre demande : je suis disponible pour répondre à toutes vos questions sur l'école.`
      : `Salut ${m.first_name}, je suis ${amb.first_name}, en ${amb.level} à Albert School. L'équipe admissions m'a transmis ta demande : n'hésite pas à me poser toutes tes questions sur l'école !`
  } else if (m.language === "Spanish") {
    text = parent
      ? `Hola ${m.first_name}, soy ${amb.first_name}, estudiante de ${amb.level} en Albert School. El equipo de admisiones me ha pasado su solicitud: estoy disponible para responder a todas sus preguntas sobre la escuela.`
      : `¡Hola ${m.first_name}! Soy ${amb.first_name}, estudiante de ${amb.level} en Albert School. El equipo de admisiones me ha pasado tu solicitud: ¡pregúntame todo lo que quieras sobre la escuela!`
  } else if (m.language === "Italian") {
    text = parent
      ? `Buongiorno ${m.first_name}, sono ${amb.first_name}, ${amb.gender === "F" ? "studentessa" : "studente"} ${amb.level} presso Albert School. Il team ammissioni mi ha inoltrato la sua richiesta: sono a disposizione per rispondere a tutte le sue domande sulla scuola.`
      : `Ciao ${m.first_name}, sono ${amb.first_name}, ${amb.gender === "F" ? "studentessa" : "studente"} ${amb.level} ad Albert School. Il team ammissioni mi ha passato la tua richiesta: chiedimi pure tutto quello che vuoi sulla scuola!`
  } else {
    text = `Hi ${m.first_name}, I'm ${amb.first_name}, a ${amb.level} student at Albert School. The admissions team passed on your request, so feel free to ask me anything about the school${parent ? " and what it could offer your child" : ""}!`
  }
  return `https://wa.me/${m.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
}
