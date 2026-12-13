export default async function handler(req, res) {
  try {
    const response = await fetch('https://api.tfl.gov.uk/StopPoint/940GZZLULYN/Arrivals', {
      signal: AbortSignal.timeout(8000),
      headers: process.env.TFL_APP_KEY ? {app_key: process.env.TFL_APP_KEY} : {}
    })
    if (!response.ok) throw Error('TfL HTTP ' + response.status)
    const data = await response.json()
    const trains = data.filter(r => r.lineId === 'central' && /westbound/i.test(r.platformName))
      .map(r => ({
        name: (r.destinationName || r.towards || 'See front').replace(/ Underground Station$/i,''),
        at: Date.parse(r.expectedArrival)
      })).filter(t => Number.isFinite(t.at)).sort((a,b) => a.at-b.at)
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=15')
    res.status(200).json({updated:Date.now(), trains})
  } catch (error) {
    console.error(error.message)
    res.status(502).json({error:'TfL unavailable'})
  }
}
