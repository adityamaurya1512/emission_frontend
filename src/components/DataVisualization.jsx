import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { BarChart3 } from 'lucide-react';
import './DataVisualization.css';

const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe', '#43e97b', '#fa709a', '#fee140'];

function DataVisualization({ data }) {
  // Debug logging (can be removed in production)
  if (data && process.env.NODE_ENV === 'development') {
    console.log('📊 Chart Data Received:', {
      isArray: Array.isArray(data),
      length: Array.isArray(data) ? data.length : 0,
      sample: Array.isArray(data) && data.length > 0 ? data[0] : null,
      keys: Array.isArray(data) && data.length > 0 ? Object.keys(data[0]) : []
    });
  }

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="visualization-placeholder">
        <div className="placeholder-content">
          <h2>
            <BarChart3 className="header-icon" size={24} />
            Data Visualization
          </h2>
          <p>Ask a question about emissions data to see visualizations here.</p>
          <div className="example-queries">
            <p>Try asking:</p>
            <ul>
              <li>"What are total emissions by industry?"</li>
              <li>"Show emissions by sector"</li>
              <li>"Compare emissions across years"</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Determine chart type based on data structure
  const getChartType = () => {
    const firstRow = data[0];
    const keys = Object.keys(firstRow);
    
    // Check if we have year data (time series) - prioritize line chart
    if (keys.includes('year') && data.length > 1) {
      return 'line';
    }
    
    // Check if we have normalized chart data with 'name' and 'value'
    if (keys.includes('name') && keys.includes('value')) {
      // Use pie for small datasets (<= 8 items), bar for larger
      if (data.length <= 8) {
        return 'pie';
      }
      return 'bar';
    }
    
    // Check if we have aggregated data (total/sum)
    if (keys.includes('total') || keys.includes('sum')) {
      if (data.length <= 8) {
        return 'pie';
      }
      return 'bar';
    }
    
    // Check if we have grouped data (industry, sector)
    if (keys.includes('industry') || keys.includes('sector')) {
      if (data.length <= 8) {
        return 'pie';
      }
      return 'bar';
    }
    
    // Default to bar chart
    return 'bar';
  };

  const chartType = getChartType();
  const firstRow = data[0];
  const keys = Object.keys(firstRow).filter(k => 
    k !== 'id' && k !== 'created_at' && k !== 'unit' && k !== 'country'
  );

  // Prepare data for charts
  const prepareChartData = () => {
    // If data is already normalized (has 'name' and 'value'), use it directly
    if (keys.includes('name') && keys.includes('value')) {
      return data.map(row => ({
        name: row.name || 'Unknown',
        value: Number(row.value) || 0
      }));
    }
    
    // Time series data (has 'year')
    if (keys.includes('year')) {
      return data.map(row => ({
        year: row.year,
        value: Number(row.value) || 0,
        ...(row.industry && { industry: row.industry }),
        ...(row.sector && { sector: row.sector })
      }));
    }
    
    // Aggregated data (has 'total' or 'sum')
    if (keys.includes('total') || keys.includes('sum')) {
      return data.map(row => ({
        name: row.industry || row.sector || row.category || 'Total',
        value: Number(row.total || row.sum || row.value) || 0
      }));
    }
    
    // Raw data with 'value' key
    if (keys.includes('value')) {
      const categoryKey = keys.find(k => 
        k !== 'value' && 
        k !== 'year' &&
        ['industry', 'sector', 'category', 'name'].includes(k)
      ) || keys.find(k => k !== 'value' && typeof data[0][k] === 'string');
      
      return data.map(row => ({
        name: categoryKey ? (row[categoryKey] || 'Unknown') : 'Unknown',
        value: Number(row.value) || 0
      }));
    }
    
    // Fallback: use first string key as name, first number key as value
    const nameKey = keys.find(k => typeof data[0][k] === 'string');
    const valueKey = keys.find(k => typeof data[0][k] === 'number');
    
    if (nameKey && valueKey) {
      return data.map(row => ({
        name: row[nameKey] || 'Unknown',
        value: Number(row[valueKey]) || 0
      }));
    }
    
    // Last resort: return as-is
    return data;
  };

  const chartData = prepareChartData();

  const renderChart = () => {
    switch (chartType) {
      case 'line':
        // For line charts, check if we have multiple series
        const hasMultipleSeries = chartData.some(d => d.industry || d.sector);
        const seriesKeys = hasMultipleSeries 
          ? Array.from(new Set(chartData.map(d => d.industry || d.sector).filter(Boolean)))
          : [];
        
        // If we have multiple series, we need to pivot the data
        // Group by year and create columns for each series
        let lineChartData = chartData;
        if (hasMultipleSeries && seriesKeys.length > 0) {
          const yearMap = {};
          chartData.forEach(d => {
            const year = d.year;
            const series = d.industry || d.sector;
            if (!yearMap[year]) {
              yearMap[year] = { year };
            }
            yearMap[year][series] = d.value;
          });
          lineChartData = Object.values(yearMap).sort((a, b) => a.year - b.year);
        }
        
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={lineChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} MtCO2e`} />
              <Legend />
              {hasMultipleSeries && seriesKeys.length > 0 ? (
                seriesKeys.map((series, idx) => (
                  <Line
                    key={series}
                    type="monotone"
                    dataKey={series}
                    stroke={COLORS[idx % COLORS.length]}
                    name={series}
                    connectNulls
                  />
                ))
              ) : (
                <Line type="monotone" dataKey="value" stroke={COLORS[0]} name="Emissions" />
              )}
            </LineChart>
          </ResponsiveContainer>
        );
      
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value.toLocaleString()} MtCO2e`} />
            </PieChart>
          </ResponsiveContainer>
        );
      
      default:
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="name" 
                angle={-45} 
                textAnchor="end" 
                height={100}
                tick={{ fontSize: 11, fill: '#4a5568' }}
              />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} MtCO2e`} />
              <Legend />
              <Bar dataKey="value" fill={COLORS[0]} name="Emissions (MtCO2e)" />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div className="visualization-container">
      <div className="visualization-header">
        <h2>
          <BarChart3 className="header-icon" size={24} />
          Data Visualization
        </h2>
        <div className="data-info">
          <span>{data.length} record{data.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
      
      <div className="chart-container">
        {renderChart()}
      </div>
      
      <div className="data-table">
        <h3>Raw Data</h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                {keys.map(key => (
                  <th key={key}>{key.charAt(0).toUpperCase() + key.slice(1)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 20).map((row, idx) => (
                <tr key={idx}>
                  {keys.map(key => (
                    <td key={key}>
                      {typeof row[key] === 'number' 
                        ? row[key].toLocaleString() 
                        : row[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {data.length > 20 && (
            <p className="table-note">Showing first 20 of {data.length} records</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default DataVisualization;

