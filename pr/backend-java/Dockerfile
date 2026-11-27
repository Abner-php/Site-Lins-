FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "database_url=\"${DATABASE_URL:-jdbc:postgresql://localhost:5432/jonaslins}\"; case \"$database_url\" in postgresql://*) database_url=\"${database_url#postgresql://}\"; database_url=\"${database_url#*@}\"; jdbc_url=\"jdbc:postgresql://$database_url\" ;; *) jdbc_url=\"$database_url\" ;; esac; exec java -Dserver.port=\"${PORT:-8080}\" -jar app.jar --spring.datasource.url=\"$jdbc_url\""]
